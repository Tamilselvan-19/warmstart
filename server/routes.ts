import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response, Router } from 'express';
import express from 'express';
import multer from 'multer';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import type {
  BootstrapResponse,
  DataCoverage,
  DraftBundle,
  EmailDraft,
  EmailReport,
  EmailStatus,
  Fact,
  FounderDetailResponse,
  FounderListResponse,
  FounderWithStartup,
  MailStatus,
  MatchBand,
  Meta,
  OutreachItem,
  OutreachResponse,
  Profile,
  ProfileAnswers,
  Startup,
  Stats,
  TestSendResult,
  Tone,
} from '../shared/types';
import {
  addEvent,
  createEmail,
  createProfile,
  getDataCoverage,
  getDbPath,
  getEmail,
  getFinderCache,
  getFounder,
  getOutboxDir,
  getProfile,
  getSavedIds,
  getStatsCounts,
  getStartup,
  isSaved,
  listFounders,
  listOutreach,
  listStartups,
  listStartupsWithFounders,
  resetDemoWorkspace,
  setFinderCache,
  toggleSaved,
  updateEmail,
  updateProfile,
} from './db';
import { generateEmail, previewFor, validateDraft } from './lib/compose';
import { DEMO_PROFILE_ID } from './lib/demo';
import { findEmailRoutes } from './lib/emailFinder';
import { parseCvBuffer, extractFacts } from './lib/extract';
import { rankFounders, scoreMatch } from './lib/match';
import { sanitizeHeader } from './lib/text';

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(process.cwd(), 'data');
const SESSION_COOKIE = 'warmstart_profile';
const TONES: Tone[] = ['warm', 'direct', 'curious'];
const STATUSES: EmailStatus[] = ['draft', 'test_sent', 'replied', 'meeting', 'bounced', 'archived'];
const FACT_TYPES: Fact['type'][] = [
  'education',
  'company',
  'skill',
  'interest',
  'achievement',
  'location',
  'project',
];

class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function asyncRoute(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    void handler(req, res, next).catch(next);
  };
}

function getSessionProfile(req: Request): Profile {
  const cookieId = readCookie(req, SESSION_COOKIE);
  if (cookieId) {
    const profile = getProfile(cookieId);
    if (profile) return profile;
  }
  const demo = getProfile(DEMO_PROFILE_ID);
  if (!demo) throw new HttpError(500, 'Demo profile is not initialized. Run the reset script.');
  return demo;
}

function readCookie(req: Request, name: string): string | undefined {
  const raw = req.headers.cookie;
  if (!raw) return undefined;
  for (const part of raw.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return undefined;
}

function setSession(res: Response, profile: Profile): void {
  res.cookie(SESSION_COOKIE, profile.id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE === 'true',
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function requireField<T>(value: T | null | undefined, message: string): T {
  if (value === null || value === undefined) throw new HttpError(404, message);
  return value;
}

function parseTone(value: unknown): Tone {
  return TONES.includes(value as Tone) ? (value as Tone) : 'warm';
}

function statusLabel(status: EmailStatus): string {
  return {
    draft: 'Draft',
    test_sent: 'Test sent',
    replied: 'Replied',
    meeting: 'Meeting',
    bounced: 'Bounced',
    archived: 'Archived',
  }[status];
}

const factSchema = z.object({
  id: z.string().max(120).optional(),
  type: z.enum(FACT_TYPES as [Fact['type'], ...Fact['type'][]]),
  label: z.string().trim().min(1).max(220),
  detail: z.string().max(1000).optional(),
  source: z.enum(['cv', 'manual', 'answer', 'demo']).optional(),
  confidence: z.number().min(0).max(1).optional(),
});

const answersSchema = z.object({
  superpower: z.string().max(600).default(''),
  lookingFor: z.string().max(1200).default(''),
  sectors: z.array(z.string().trim().min(1).max(80)).max(16).default([]),
  locations: z.array(z.string().trim().min(1).max(80)).max(16).default([]),
  stages: z.array(z.string().trim().min(1).max(80)).max(16).default([]),
  tone: z.enum(['warm', 'direct', 'curious']).default('warm'),
  dealbreaker: z.string().max(600).optional().default(''),
});

const profileCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  headline: z.string().trim().max(240).default(''),
  location: z.string().trim().max(120).default(''),
  linkedin: z.string().trim().max(300).optional(),
  website: z.string().trim().max(300).optional(),
  answers: answersSchema.default({}),
  facts: z.array(factSchema).max(80).default([]),
});

const profilePatchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(200).optional(),
  headline: z.string().trim().max(240).optional(),
  location: z.string().trim().max(120).optional(),
  linkedin: z.string().trim().max(300).optional(),
  website: z.string().trim().max(300).optional(),
  answers: answersSchema.partial().optional(),
  facts: z.array(factSchema).max(80).optional(),
});

function toFacts(input: z.infer<typeof factSchema>[]): Fact[] {
  return input.map((fact) => ({
    ...fact,
    id: fact.id || `fact-${randomUUID()}`,
    source: fact.source || 'manual',
  }));
}

function buildMeta(): Meta {
  const startups = listStartups();
  return {
    sectors: Array.from(new Set(startups.map((startup) => startup.sector))).sort(),
    locations: Array.from(new Set(startups.map((startup) => startup.location))).sort(),
    stages: Array.from(new Set(startups.map((startup) => startup.stage))).sort(),
    tones: TONES,
  };
}

function buildStats(profile: Profile): Stats {
  const founders = listFounders();
  const ranked = rankFounders(profile, founders);
  const counts = getStatsCounts(profile.id);
  const saved = getSavedIds(profile.id).length;
  const replies = Number(counts.replied || 0) + Number(counts.meeting || 0);
  const sent = Number(counts.sent || 0);
  const sectors = new Map<string, number>();
  for (const startup of listStartups()) {
    sectors.set(startup.sector, (sectors.get(startup.sector) || 0) + 1);
  }
  const recent = listOutreach(profile.id, undefined, 4);

  return {
    totalFounders: founders.length,
    totalStartups: listStartups().length,
    strongMatches: ranked.filter((match) => match.score >= 78).length,
    saved,
    drafts: Number(counts.draft || 0),
    testSends: sent,
    replies,
    meetings: Number(counts.meeting || 0),
    replyRate: sent > 0 ? Math.round((replies / sent) * 100) : 0,
    sectors: Array.from(sectors.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    recent,
  };
}

function mailStatus(): MailStatus {
  const configured = Boolean(process.env.SMTP_HOST && process.env.MAIL_FROM);
  return {
    mode: configured ? 'smtp' : 'simulated',
    configured,
    from: process.env.MAIL_FROM || undefined,
    host: process.env.SMTP_HOST || undefined,
    testRecipientRule: 'Test sends can only go to the email address on your own profile. Founder addresses are never contacted from this app.',
  };
}

function subjectOptionsFor(profile: Profile, founder: FounderWithStartup, draft: EmailDraft): string[] {
  return generateEmail(profile, founder, founder.startup, draft.tone, draft.variant).subjectOptions;
}

function bundleFor(profile: Profile, founder: FounderWithStartup, draft: EmailDraft): DraftBundle {
  const subjectOptions = subjectOptionsFor(profile, founder, draft);
  return {
    draft,
    preview: previewFor(profile, founder, draft.body, subjectOptions),
    subjectOptions,
  };
}

function createTransporter() {
  const port = Number(process.env.SMTP_PORT || 587);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth:
      process.env.SMTP_USER && process.env.SMTP_PASS
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
  });
}

function mimeEncodeHeader(value: string): string {
  if (/^[\x20-\x7E]*$/.test(value)) return value;
  return `=?UTF-8?B?${Buffer.from(value, 'utf8').toString('base64')}?=`;
}

function mimeBase64Lines(value: string): string {
  return Buffer.from(value, 'utf8').toString('base64').replace(/.{1,76}/g, '$&\r\n').trimEnd();
}

function writeSimulatedEml(profile: Profile, email: EmailDraft, founder: FounderWithStartup): string {
  const outbox = getOutboxDir();
  fs.mkdirSync(outbox, { recursive: true });
  const filePath = path.join(outbox, `${email.id}.eml`);
  const body = [
    email.body,
    '',
    '---',
    'Warmstart simulation: SMTP was not configured, so this email was written to disk instead of being delivered.',
    'The tool never sends email to founders. In a real workflow you would export this draft and send it from your own inbox.',
  ].join('\r\n');
  const eml = [
    `From: ${mimeEncodeHeader(sanitizeHeader(profile.name))} <${profile.email}>`,
    `To: ${profile.email}`,
    `Subject: ${mimeEncodeHeader(sanitizeHeader(`[Test] ${email.subject}`))}`,
    `Date: ${new Date().toUTCString()}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="utf-8"',
    'Content-Transfer-Encoding: base64',
    'X-Warmstart-Mode: simulated',
    `X-Warmstart-Founder: ${mimeEncodeHeader(sanitizeHeader(founder.name))}`,
    '',
    mimeBase64Lines(body),
  ].join('\r\n');
  fs.writeFileSync(filePath, eml, 'utf8');
  return path.relative(process.cwd(), filePath).split(path.sep).join('/');
}

function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function createApiRouter(): Router {
  const router = express.Router();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 4 * 1024 * 1024, files: 1 },
  });

  router.get('/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'warmstart',
      time: new Date().toISOString(),
      database: getDbPath(),
    });
  });

  router.get('/bootstrap', (req, res) => {
    const profile = getSessionProfile(req);
    const payload: BootstrapResponse = {
      profile,
      demoProfileId: DEMO_PROFILE_ID,
      isDemo: profile.id === DEMO_PROFILE_ID,
      meta: buildMeta(),
      coverage: getDataCoverage(),
      mail: mailStatus(),
      stats: buildStats(profile),
      coverageNote:
        'A curated slice of 32 companies and 58 founders. It is intentionally small, sourced and reviewable — not a production-scale database.',
    };
    res.json(payload);
  });

  router.get('/profile', (req, res) => {
    res.json(getSessionProfile(req));
  });

  router.post('/profiles', (req, res) => {
    const parsed = profileCreateSchema.parse(req.body);
    const profile = createProfile({
      ...parsed,
      answers: parsed.answers,
      facts: toFacts(parsed.facts),
    });
    setSession(res, profile);
    res.status(201).json(profile);
  });

  router.patch('/profile', (req, res) => {
    const profile = getSessionProfile(req);
    const parsed = profilePatchSchema.parse(req.body);
    const updated = updateProfile(profile.id, {
      ...parsed,
      answers: parsed.answers as Partial<ProfileAnswers> | undefined,
      facts: parsed.facts ? toFacts(parsed.facts) : undefined,
    });
    res.json(updated);
  });

  router.post('/session/demo', (_req, res) => {
    const profile = getProfile(DEMO_PROFILE_ID);
    if (!profile) throw new HttpError(500, 'Demo profile is not initialized.');
    setSession(res, profile);
    res.json(profile);
  });

  router.post('/demo/reset', (_req, res) => {
    const profile = resetDemoWorkspace();
    setSession(res, profile);
    res.json({ profile, stats: buildStats(profile) });
  });

  router.get('/profile/cv/sample', (_req, res) => {
    const samplePath = path.join(DATA_DIR, 'sample-cv.txt');
    if (!fs.existsSync(samplePath)) throw new HttpError(404, 'Sample CV not found.');
    const parsed = extractFacts(fs.readFileSync(samplePath, 'utf8'), 'sample-cv.txt');
    res.json({ ...parsed, sample: true });
  });

  router.post(
    '/profile/cv',
    upload.single('file'),
    asyncRoute(async (req, res) => {
      if (req.file) {
        const parsed = await parseCvBuffer(req.file.buffer, req.file.mimetype, req.file.originalname);
        res.json(parsed);
        return;
      }
      const text = typeof req.body?.text === 'string' ? req.body.text : '';
      if (!text.trim()) throw new HttpError(400, 'Upload a CV file or paste CV text.');
      if (text.length > 120_000) throw new HttpError(413, 'That CV is too long. Keep it under 120,000 characters.');
      res.json(extractFacts(text, typeof req.body?.filename === 'string' ? req.body.filename : 'pasted-cv.txt'));
    }),
  );

  router.get('/meta', (_req, res) => {
    res.json(buildMeta());
  });

  router.get('/startups', (_req, res) => {
    const items: Startup[] = listStartupsWithFounders();
    res.json({ items, coverage: getDataCoverage() });
  });

  router.get('/founders', (req, res) => {
    const profile = getSessionProfile(req);
    const q = String(req.query.q || '').trim().toLowerCase();
    const sector = String(req.query.sector || '').trim();
    const stage = String(req.query.stage || '').trim();
    const location = String(req.query.location || '').trim();
    const band = String(req.query.band || '').trim() as MatchBand;
    const savedOnly = String(req.query.saved || '') === '1';
    const offset = Math.max(0, Number(req.query.offset || 0) || 0);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 24) || 24));

    const founders = listFounders();
    const ranked = rankFounders(profile, founders);
    const savedIds = new Set(getSavedIds(profile.id));
    const startupById = new Map(listStartups().map((startup) => [startup.id, startup]));
    const founderById = new Map(founders.map((founder) => [founder.id, founder]));

    const bandCounts: Record<MatchBand, number> = { strong: 0, good: 0, fair: 0, low: 0 };
    for (const match of ranked) bandCounts[match.band] += 1;

    const matches = ranked
      .map((match) => {
        const founder = founderById.get(match.founderId);
        return founder ? { founder, match } : null;
      })
      .filter((item): item is { founder: FounderWithStartup; match: (typeof ranked)[number] } => Boolean(item))
      .filter(({ founder, match }) => {
        if (sector && founder.startup.sector !== sector) return false;
        if (stage && founder.startup.stage !== stage) return false;
        if (location && founder.startup.location !== location && founder.location !== location) return false;
        if (band && match.band !== band) return false;
        if (savedOnly && !savedIds.has(founder.id)) return false;
        if (q) {
          const haystack = [
            founder.name,
            founder.role,
            founder.bio,
            founder.startup.name,
            founder.startup.sector,
            founder.startup.subsector,
            founder.startup.location,
            founder.location,
            ...founder.education,
            ...founder.pastCompanies,
            ...founder.skills,
            ...founder.interests,
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      });

    const total = matches.length;
    const items = matches.slice(offset, offset + limit).map(({ founder, match }) => ({
      founder,
      match,
      saved: savedIds.has(founder.id),
    }));

    const payload: FounderListResponse = {
      items,
      total,
      bandCounts,
      savedCount: savedIds.size,
    };
    res.json(payload);
  });

  router.get('/founders/:id', (req, res) => {
    const profile = getSessionProfile(req);
    const founder = requireField(getFounder(req.params.id), 'Founder not found');
    const emails = listOutreach(profile.id)
      .filter((email) => email.founderId === founder.id)
      .slice(0, 10);
    const payload: FounderDetailResponse = {
      founder,
      match: scoreMatch(profile, founder),
      saved: isSaved(profile.id, founder.id),
      emails,
    };
    res.json(payload);
  });

  router.post('/founders/:id/save', (req, res) => {
    const profile = getSessionProfile(req);
    const founder = requireField(getFounder(req.params.id), 'Founder not found');
    res.json({ saved: toggleSaved(profile.id, founder.id) });
  });

  router.get(
    '/founders/:id/email-routes',
    asyncRoute(async (req, res) => {
      const founder = requireField(getFounder(req.params.id), 'Founder not found');
      const key = `${founder.id}:${founder.startup.domain}`;
      if (String(req.query.refresh || '') !== '1') {
        const cached = getFinderCache(key);
        if (cached?.payload) {
          res.json(cached.payload);
          return;
        }
      }
      const result = await findEmailRoutes(founder, founder.startup);
      setFinderCache(key, result);
      res.json(result);
    }),
  );

  router.post('/drafts/generate', (req, res) => {
    const profile = getSessionProfile(req);
    const founderId = z.string().min(1).parse(req.body?.founderId);
    const founder = requireField(getFounder(founderId), 'Founder not found');
    const tone = parseTone(req.body?.tone);
    const variant = Number.isFinite(Number(req.body?.variant)) ? Math.max(0, Math.floor(Number(req.body.variant))) : 0;
    const replaceEmailId = typeof req.body?.replaceEmailId === 'string' ? req.body.replaceEmailId : null;
    const generated = generateEmail(profile, founder, founder.startup, tone, variant);

    let draft: EmailDraft;
    if (replaceEmailId) {
      const existing = requireField(getEmail(replaceEmailId), 'Draft not found');
      if (existing.profileId !== profile.id || existing.founderId !== founder.id) {
        throw new HttpError(403, 'That draft belongs to a different profile or founder.');
      }
      draft = updateEmail(
        existing.id as string,
        {
          subject: generated.draft.subject,
          body: generated.draft.body,
          tone: generated.draft.tone,
          variant: generated.draft.variant,
          grounding: generated.draft.grounding,
          evidence: generated.draft.evidence,
          edited: false,
        },
        { type: 'regenerated', detail: `Regenerated with a ${tone} tone (variant ${variant + 1}).` },
      );
    } else {
      draft = createEmail({
        profileId: profile.id,
        founderId: founder.id,
        startupId: founder.startupId,
        subject: generated.draft.subject,
        body: generated.draft.body,
        tone: generated.draft.tone,
        variant: generated.draft.variant,
        grounding: generated.draft.grounding,
        evidence: generated.draft.evidence,
        status: 'draft',
      });
    }

    const payload: DraftBundle = {
      draft,
      preview: generated.preview,
      subjectOptions: generated.subjectOptions,
    };
    res.status(201).json(payload);
  });

  router.get('/emails/:id', (req, res) => {
    const profile = getSessionProfile(req);
    const email = requireField(getEmail(req.params.id), 'Draft not found');
    if (email.profileId !== profile.id) throw new HttpError(403, 'That draft belongs to a different profile.');
    const founder = requireField(getFounder(email.founderId), 'Founder not found');
    res.json({
      ...bundleFor(profile, founder, email),
      founder,
    });
  });

  router.patch('/emails/:id', (req, res) => {
    const profile = getSessionProfile(req);
    const email = requireField(getEmail(req.params.id), 'Draft not found');
    if (email.profileId !== profile.id) throw new HttpError(403, 'That draft belongs to a different profile.');
    const founder = requireField(getFounder(email.founderId), 'Founder not found');
    const patch = z
      .object({
        subject: z.string().max(200).optional(),
        body: z.string().max(6000).optional(),
        tone: z.enum(['warm', 'direct', 'curious']).optional(),
      })
      .parse(req.body || {});

    const subject = patch.subject ?? email.subject;
    const body = patch.body ?? email.body;
    const errors = validateDraft(subject, body);
    if (errors.length) throw new HttpError(400, errors.join(' '));

    const changed = subject !== email.subject || body !== email.body;
    const updated = updateEmail(
      email.id as string,
      {
        subject: subject.trim(),
        body,
        tone: patch.tone ?? email.tone,
        edited: email.edited || changed,
      },
      changed
        ? { type: 'edited', detail: 'You edited the subject or body before sending.' }
        : undefined,
    );
    const payload: DraftBundle = bundleFor(profile, founder, updated);
    res.json(payload);
  });

  router.post(
    '/emails/:id/test-send',
    asyncRoute(async (req, res) => {
      const profile = getSessionProfile(req);
      const email = requireField(getEmail(req.params.id), 'Draft not found');
      if (email.profileId !== profile.id) throw new HttpError(403, 'That draft belongs to a different profile.');
      const founder = requireField(getFounder(email.founderId), 'Founder not found');
      const errors = validateDraft(email.subject, email.body);
      if (errors.length) throw new HttpError(400, errors.join(' '));

      const recipient = profile.email.trim().toLowerCase();
      // Hard guard: this API has no parameter for a recipient. A test send always goes to the profile owner.
      if (!recipient) throw new HttpError(400, 'Add an email address to your profile before test sending.');

      const status = mailStatus();
      let updated: EmailDraft;
      let result: TestSendResult;

      if (status.mode === 'smtp' && status.configured) {
        try {
          const info = await createTransporter().sendMail({
            from: process.env.MAIL_FROM,
            to: recipient,
            subject: `[Test] ${email.subject}`,
            text: `${email.body}\n\n---\nWarmstart test send. Intended for ${founder.name} at ${founder.startup.name}, delivered to your own inbox only.`,
          });
          updated = updateEmail(
            email.id as string,
            { status: 'test_sent', sentAt: new Date().toISOString(), testArtifact: info.messageId || null },
            {
              type: 'test_sent',
              detail: `Test email delivered to ${recipient} (SMTP configured). Founder was not contacted.`,
            },
          );
          result = {
            ok: true,
            mode: 'smtp',
            recipient,
            message: `Test email sent to ${recipient}. No founder was contacted.`,
            artifact: info.messageId || null,
            draft: updated,
          };
        } catch (error) {
          throw new HttpError(
            502,
            `SMTP could not deliver the test email: ${error instanceof Error ? error.message : 'unknown error'}. Nothing was sent to the founder.`,
          );
        }
      } else {
        const artifact = writeSimulatedEml(profile, email, founder);
        updated = updateEmail(
          email.id as string,
          { status: 'test_sent', sentAt: new Date().toISOString(), testArtifact: artifact },
          {
            type: 'test_simulated',
            detail: `SMTP is not configured, so the test send to ${recipient} was written to ${artifact}. No real email left the machine.`,
          },
        );
        result = {
          ok: true,
          mode: 'simulated',
          recipient,
          message: `SMTP is not configured, so Warmstart wrote a real .eml file instead of sending. It is addressed to ${recipient}, never to the founder.`,
          artifact,
          draft: updated,
        };
      }

      res.json(result);
    }),
  );

  router.get('/emails/:id/artifact', (req, res) => {
    const profile = getSessionProfile(req);
    const email = requireField(getEmail(req.params.id), 'Draft not found');
    if (email.profileId !== profile.id) throw new HttpError(403, 'That draft belongs to a different profile.');
    if (!email.testArtifact) throw new HttpError(404, 'This draft has no .eml artifact.');
    const outbox = path.resolve(getOutboxDir());
    const artifact = path.resolve(process.cwd(), email.testArtifact);
    if (!artifact.startsWith(outbox + path.sep)) throw new HttpError(403, 'Artifact is outside the outbox.');
    if (!fs.existsSync(artifact)) throw new HttpError(404, 'The .eml artifact is no longer on disk.');
    res.download(artifact, path.basename(artifact));
  });

  router.patch('/emails/:id/status', (req, res) => {
    const profile = getSessionProfile(req);
    const email = requireField(getEmail(req.params.id), 'Draft not found');
    if (email.profileId !== profile.id) throw new HttpError(403, 'That draft belongs to a different profile.');
    const status = z.enum(STATUSES as [EmailStatus, ...EmailStatus[]]).parse(req.body?.status);
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 800) : '';
    if (status === 'draft') throw new HttpError(400, 'Use the composer to move an email back to draft.');
    const eventType = status === 'archived' ? 'archived' : status === 'bounced' ? 'bounced' : status === 'meeting' ? 'meeting' : status === 'replied' ? 'replied' : 'note';
    const updated = updateEmail(
      email.id as string,
      { status },
      {
        type: eventType,
        detail: note || `Status changed to ${statusLabel(status)}. This is local tracking, not a real inbox sync.`,
      },
    );
    res.json(updated);
  });

  router.post('/emails/:id/note', (req, res) => {
    const profile = getSessionProfile(req);
    const email = requireField(getEmail(req.params.id), 'Draft not found');
    if (email.profileId !== profile.id) throw new HttpError(403, 'That draft belongs to a different profile.');
    const detail = z.string().trim().min(1).max(800).parse(req.body?.detail);
    addEvent(email.id as string, 'note', detail);
    res.json({ ok: true });
  });

  router.get('/outreach', (req, res) => {
    const profile = getSessionProfile(req);
    const statusParam = String(req.query.status || '');
    const status = STATUSES.includes(statusParam as EmailStatus) ? (statusParam as EmailStatus) : undefined;
    const items: OutreachItem[] = listOutreach(profile.id, status);
    const counts = getStatsCounts(profile.id);
    const payload: OutreachResponse = { items, counts };
    res.json(payload);
  });

  router.get('/outreach/export.csv', (req, res) => {
    const profile = getSessionProfile(req);
    const items = listOutreach(profile.id);
    const header = [
      'founder',
      'startup',
      'role',
      'sector',
      'stage',
      'status',
      'subject',
      'last_event',
      'updated_at',
      'sent_at',
      'edited',
      'test_artifact',
    ];
    const rows = items.map((item) => [
      item.founder.name,
      item.founder.startup.name,
      item.founder.role,
      item.founder.startup.sector,
      item.founder.startup.stage,
      item.status,
      item.subject,
      item.lastEvent?.detail || '',
      item.updatedAt || '',
      item.sentAt || '',
      item.edited ? 'yes' : 'no',
      item.testArtifact || '',
    ]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="warmstart-outreach-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(`\uFEFF${csv}`);
  });

  router.get('/stats', (req, res) => {
    const profile = getSessionProfile(req);
    res.json(buildStats(profile));
  });

  router.get('/data/coverage', (_req, res) => {
    const coverage: DataCoverage = getDataCoverage();
    res.json(coverage);
  });

  router.get('/report/emails', (_req, res) => {
    const reportPath = path.join(DATA_DIR, 'email-report.json');
    if (!fs.existsSync(reportPath)) {
      res.json({ report: null, hint: 'Run npm run verify:emails to generate real MX results.' });
      return;
    }
    try {
      const report = JSON.parse(fs.readFileSync(reportPath, 'utf8')) as EmailReport;
      res.json({ report, hint: null });
    } catch {
      res.json({ report: null, hint: 'The saved email report is not valid JSON. Re-run npm run verify:emails.' });
    }
  });

  router.get('/mail/status', (_req, res) => {
    res.json(mailStatus());
  });

  return router;
}

export { HttpError };
