import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  DataCoverage,
  EmailDraft,
  EmailStatus,
  Founder,
  FounderWithStartup,
  OutreachEvent,
  OutreachItem,
  Profile,
  ProfileAnswers,
  SourceRef,
  Startup,
  StartupSummary,
} from '../shared/types';
import { generateEmail } from './lib/compose';
import { DEMO_PROFILE_ID, DEMO_PROFILE_INPUT } from './lib/demo';
import { canonicalStage } from './lib/canonical';

const ROOT = process.cwd();
const ROOT_DATA_DIR = path.join(ROOT, 'data');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : ROOT_DATA_DIR;
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'warmstart.db');

/**
 * Reference files (seed, sample CV, MX report) may live in the image while the
 * writable data directory is a mounted volume. Prefer an explicit path, then a
 * copy inside DATA_DIR, then the repository's data directory.
 */
function referencePath(fileName: string): string {
  const inDataDir = path.join(DATA_DIR, fileName);
  if (fs.existsSync(inDataDir)) return inDataDir;
  return path.join(ROOT_DATA_DIR, fileName);
}

const SEED_PATH = process.env.SEED_PATH || referencePath('startups.json');
const OUTBOX_DIR = path.join(DATA_DIR, 'outbox');

let database: DatabaseSync | null = null;

interface RawFounder extends Omit<Founder, 'startupId' | 'sources'> {
  sources?: SourceRef[];
}

interface RawStartup extends Omit<Startup, 'founders'> {
  founders: RawFounder[];
}

interface RawSeed {
  startups: RawStartup[];
}

export interface ProfileInput {
  id?: string;
  name: string;
  email: string;
  headline: string;
  location: string;
  linkedin?: string;
  website?: string;
  answers: ProfileAnswers;
  facts: Profile['facts'];
  isDemo?: boolean;
}

export interface EmailInput {
  profileId: string;
  founderId: string;
  startupId: string;
  subject: string;
  body: string;
  tone: EmailDraft['tone'];
  variant: number;
  grounding: EmailDraft['grounding'];
  evidence: EmailDraft['evidence'];
  status?: EmailStatus;
  edited?: boolean;
  testArtifact?: string | null;
  sentAt?: string | null;
  createdAt?: string;
  demo?: boolean;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  headline TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  linkedin TEXT,
  website TEXT,
  answers TEXT NOT NULL,
  facts TEXT NOT NULL,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS startups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  domain TEXT NOT NULL,
  website TEXT NOT NULL,
  sector TEXT NOT NULL,
  subsector TEXT NOT NULL,
  stage TEXT NOT NULL,
  location TEXT NOT NULL,
  founded INTEGER NOT NULL,
  headcount TEXT NOT NULL,
  description TEXT NOT NULL,
  why_now TEXT NOT NULL,
  conversation_hooks TEXT NOT NULL,
  careers_url TEXT NOT NULL,
  public_email TEXT,
  sources TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS founders (
  id TEXT PRIMARY KEY,
  startup_id TEXT NOT NULL REFERENCES startups(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  bio TEXT NOT NULL,
  location TEXT NOT NULL,
  education TEXT NOT NULL,
  past_companies TEXT NOT NULL,
  skills TEXT NOT NULL,
  interests TEXT NOT NULL,
  linkedin TEXT,
  twitter TEXT,
  sources TEXT NOT NULL,
  public_email TEXT,
  email_status TEXT,
  email_pattern TEXT,
  email_confidence INTEGER
);

CREATE TABLE IF NOT EXISTS emails (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  founder_id TEXT NOT NULL REFERENCES founders(id) ON DELETE CASCADE,
  startup_id TEXT NOT NULL REFERENCES startups(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  tone TEXT NOT NULL,
  variant INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  grounding TEXT NOT NULL,
  evidence TEXT NOT NULL,
  edited INTEGER NOT NULL DEFAULT 0,
  test_artifact TEXT,
  demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  sent_at TEXT
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  email_id TEXT NOT NULL REFERENCES emails(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS saved_people (
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  founder_id TEXT NOT NULL REFERENCES founders(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (profile_id, founder_id)
);

CREATE TABLE IF NOT EXISTS email_finder_cache (
  domain TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  checked_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_founders_startup ON founders(startup_id);
CREATE INDEX IF NOT EXISTS idx_emails_profile ON emails(profile_id, updated_at);
CREATE INDEX IF NOT EXISTS idx_events_email ON events(email_id, created_at);
`;

function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || !value.trim()) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function normalizeAnswers(answers: Partial<ProfileAnswers> | undefined): ProfileAnswers {
  return {
    superpower: answers?.superpower || '',
    lookingFor: answers?.lookingFor || '',
    sectors: answers?.sectors || [],
    locations: answers?.locations || [],
    stages: (answers?.stages || []).map(canonicalStage),
    tone: answers?.tone === 'direct' || answers?.tone === 'curious' ? answers.tone : 'warm',
    dealbreaker: answers?.dealbreaker || '',
  };
}

function withFactIds(facts: Profile['facts']): Profile['facts'] {
  return facts.map((fact) => ({
    ...fact,
    id: fact.id || `fact-${randomUUID()}`,
    source: fact.source || 'manual',
  }));
}

function rowToProfile(row: Record<string, unknown>): Profile {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    headline: String(row.headline || ''),
    location: String(row.location || ''),
    linkedin: row.linkedin ? String(row.linkedin) : undefined,
    website: row.website ? String(row.website) : undefined,
    answers: normalizeAnswers(parseJson<Partial<ProfileAnswers>>(row.answers, {})),
    facts: withFactIds(parseJson<Profile['facts']>(row.facts, [])),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    isDemo: Boolean(row.is_demo),
  };
}

function rowToStartup(row: Record<string, unknown>): StartupSummary {
  return {
    id: String(row.id),
    name: String(row.name),
    domain: String(row.domain),
    website: String(row.website),
    sector: String(row.sector),
    subsector: String(row.subsector),
    stage: String(row.stage),
    location: String(row.location),
    founded: Number(row.founded),
    headcount: String(row.headcount),
    description: String(row.description),
    whyNow: String(row.why_now),
    conversationHooks: parseJson<string[]>(row.conversation_hooks, []),
    careersUrl: String(row.careers_url),
    publicEmail: row.public_email ? String(row.public_email) : null,
    sources: parseJson<SourceRef[]>(row.sources, []),
  };
}

function rowToFounder(row: Record<string, unknown>): Founder {
  return {
    id: String(row.id),
    startupId: String(row.startup_id),
    name: String(row.name),
    role: String(row.role),
    bio: String(row.bio),
    location: String(row.location),
    education: parseJson<string[]>(row.education, []),
    pastCompanies: parseJson<string[]>(row.past_companies, []),
    skills: parseJson<string[]>(row.skills, []),
    interests: parseJson<string[]>(row.interests, []),
    linkedin: row.linkedin ? String(row.linkedin) : null,
    twitter: row.twitter ? String(row.twitter) : null,
    sources: parseJson<SourceRef[]>(row.sources, []),
    publicEmail: row.public_email ? String(row.public_email) : null,
    emailStatus: (row.email_status as Founder['emailStatus']) || 'unknown',
    emailPattern: row.email_pattern ? String(row.email_pattern) : null,
    emailConfidence: row.email_confidence === null || row.email_confidence === undefined ? null : Number(row.email_confidence),
  };
}

function rowToEvent(row: Record<string, unknown>): OutreachEvent {
  return {
    id: String(row.id),
    emailId: String(row.email_id),
    type: String(row.type) as OutreachEvent['type'],
    detail: String(row.detail || ''),
    createdAt: String(row.created_at),
  };
}

function rowToEmail(row: Record<string, unknown>): EmailDraft {
  return {
    id: String(row.id),
    profileId: String(row.profile_id),
    founderId: String(row.founder_id),
    startupId: String(row.startup_id),
    subject: String(row.subject),
    body: String(row.body),
    tone: String(row.tone) as EmailDraft['tone'],
    variant: Number(row.variant),
    grounding: parseJson<EmailDraft['grounding']>(row.grounding, []),
    evidence: parseJson<EmailDraft['evidence']>(row.evidence, []),
    status: String(row.status) as EmailStatus,
    edited: Boolean(row.edited),
    testArtifact: row.test_artifact ? String(row.test_artifact) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    sentAt: row.sent_at ? String(row.sent_at) : null,
  };
}

export function getDb(): DatabaseSync {
  if (database) return database;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(OUTBOX_DIR, { recursive: true });
  database = new DatabaseSync(DB_PATH);
  database.exec('PRAGMA journal_mode = WAL;');
  database.exec('PRAGMA foreign_keys = ON;');
  database.exec(SCHEMA);
  migrate(database);
  seedStartups(database);
  ensureDemoProfile(database);
  ensureDemoEmails(database);
  return database;
}

function migrate(db: DatabaseSync): void {
  const columns = db.prepare('PRAGMA table_info(emails)').all() as { name: string }[];
  const names = new Set(columns.map((column) => column.name));
  if (!names.has('demo')) db.exec('ALTER TABLE emails ADD COLUMN demo INTEGER NOT NULL DEFAULT 0;');
  if (!names.has('test_artifact')) db.exec('ALTER TABLE emails ADD COLUMN test_artifact TEXT;');
}

function seedStartups(db: DatabaseSync): void {
  const count = db.prepare('SELECT COUNT(*) AS count FROM startups').get() as { count: number };
  if (Number(count.count) > 0) return;

  if (!fs.existsSync(SEED_PATH)) {
    throw new Error(`Seed file not found at ${SEED_PATH}`);
  }
  const seed = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8')) as RawSeed;
  if (!Array.isArray(seed.startups) || seed.startups.length === 0) {
    throw new Error('Seed file has no startups.');
  }

  const insertStartup = db.prepare(`
    INSERT INTO startups (
      id, name, domain, website, sector, subsector, stage, location, founded,
      headcount, description, why_now, conversation_hooks, careers_url, public_email, sources
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertFounder = db.prepare(`
    INSERT INTO founders (
      id, startup_id, name, role, bio, location, education, past_companies,
      skills, interests, linkedin, twitter, sources, public_email, email_status,
      email_pattern, email_confidence
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  db.exec('BEGIN');
  try {
    for (const startup of seed.startups) {
      insertStartup.run(
        startup.id,
        startup.name,
        startup.domain,
        startup.website,
        startup.sector,
        startup.subsector,
        startup.stage,
        startup.location,
        startup.founded,
        startup.headcount,
        startup.description,
        startup.whyNow,
        JSON.stringify(startup.conversationHooks || []),
        startup.careersUrl,
        startup.publicEmail || null,
        JSON.stringify(startup.sources || []),
      );
      for (const founder of startup.founders || []) {
        insertFounder.run(
          founder.id,
          startup.id,
          founder.name,
          founder.role,
          founder.bio,
          founder.location || startup.location,
          JSON.stringify(founder.education || []),
          JSON.stringify(founder.pastCompanies || []),
          JSON.stringify(founder.skills || []),
          JSON.stringify(founder.interests || []),
          founder.linkedin || null,
          founder.twitter || null,
          JSON.stringify(founder.sources || startup.sources || []),
          founder.publicEmail || null,
          founder.emailStatus || 'unknown',
          founder.emailPattern || null,
          founder.emailConfidence ?? null,
        );
      }
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function seedDemoProfile(db: DatabaseSync): void {
  const existing = db.prepare('SELECT id FROM profiles WHERE id = ?').get(DEMO_PROFILE_ID);
  if (existing) return;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO profiles (id, name, email, headline, location, linkedin, website, answers, facts, is_demo, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `).run(
    DEMO_PROFILE_ID,
    DEMO_PROFILE_INPUT.name,
    DEMO_PROFILE_INPUT.email,
    DEMO_PROFILE_INPUT.headline,
    DEMO_PROFILE_INPUT.location,
    DEMO_PROFILE_INPUT.linkedin,
    DEMO_PROFILE_INPUT.website,
    JSON.stringify(DEMO_PROFILE_INPUT.answers),
    JSON.stringify(DEMO_PROFILE_INPUT.facts),
    now,
    now,
  );
}

function getMeta(db: DatabaseSync, key: string): string | null {
  const row = db.prepare('SELECT value FROM app_meta WHERE key = ?').get(key) as { value: string } | undefined;
  return row?.value ?? null;
}

function setMeta(db: DatabaseSync, key: string, value: string): void {
  db.prepare('INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)').run(key, value);
}

function ensureDemoProfile(db: DatabaseSync): void {
  seedDemoProfile(db);
}

function ensureDemoEmails(db: DatabaseSync): void {
  if (getMeta(db, 'demo_seeded_v1') === 'true') return;
  const profile = getProfile(DEMO_PROFILE_ID);
  if (!profile) return;

  const samples: { founderId: string; status: EmailStatus; daysAgo: number; tone: EmailDraft['tone']; variant: number; reply?: string }[] = [
    { founderId: 'sujeet-kumar', status: 'draft', daysAgo: 0, tone: 'warm', variant: 0 },
    { founderId: 'vaibhav-gupta', status: 'test_sent', daysAgo: 2, tone: 'direct', variant: 1 },
    { founderId: 'deepinder-goyal', status: 'replied', daysAgo: 4, tone: 'curious', variant: 2, reply: 'Sample reply logged to demonstrate tracking. No real email was sent.' },
  ];

  for (const sample of samples) {
    const founder = getFounder(sample.founderId);
    if (!founder) continue;
    const generated = generateEmail(profile, founder, founder.startup, sample.tone, sample.variant);
    const createdAt = new Date(Date.now() - sample.daysAgo * 86_400_000).toISOString();
    const email = createEmail(
      {
        profileId: profile.id,
        founderId: founder.id,
        startupId: founder.startupId,
        subject: generated.draft.subject,
        body: generated.draft.body,
        tone: generated.draft.tone,
        variant: generated.draft.variant,
        grounding: generated.draft.grounding,
        evidence: generated.draft.evidence,
        status: sample.status,
        edited: false,
        demo: true,
        createdAt,
        sentAt: sample.status === 'draft' ? null : new Date(Date.now() - (sample.daysAgo - 1) * 86_400_000).toISOString(),
      },
      false,
    );
    if (sample.status === 'test_sent' || sample.status === 'replied') {
      addEvent(
        email.id as string,
        'test_simulated',
        'Demo sample: SMTP is not configured, so the test send was simulated (no real email left the machine).',
        new Date(Date.now() - (sample.daysAgo - 1) * 86_400_000).toISOString(),
      );
    }
    if (sample.status === 'replied' && sample.reply) {
      addEvent(email.id as string, 'replied', sample.reply, new Date(Date.now() - 86_400_000).toISOString());
    }
  }

  toggleSaved(profile.id, 'sujeet-kumar');
  toggleSaved(profile.id, 'vaibhav-gupta');
  setMeta(db, 'demo_seeded_v1', 'true');
}

export function getDbPath(): string {
  return DB_PATH;
}

export function getReferencePath(fileName: string): string {
  return referencePath(fileName);
}

export function getOutboxDir(): string {
  getDb();
  return OUTBOX_DIR;
}

export function getProfile(id: string): Profile | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM profiles WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? rowToProfile(row) : null;
}

export function createProfile(input: ProfileInput): Profile {
  const db = getDb();
  const existing = input.id ? getProfile(input.id) : null;
  if (existing) return existing;
  const id = input.id || `profile-${randomUUID()}`;
  const now = new Date().toISOString();
  const answers = normalizeAnswers(input.answers);
  const facts = withFactIds(input.facts || []);
  db.prepare(`
    INSERT INTO profiles (id, name, email, headline, location, linkedin, website, answers, facts, is_demo, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.name.trim(),
    input.email.trim().toLowerCase(),
    input.headline.trim(),
    input.location.trim(),
    input.linkedin?.trim() || null,
    input.website?.trim() || null,
    JSON.stringify(answers),
    JSON.stringify(facts),
    input.isDemo ? 1 : 0,
    now,
    now,
  );
  return getProfile(id) as Profile;
}

export function updateProfile(
  id: string,
  patch: Partial<Omit<ProfileInput, 'answers'>> & { answers?: Partial<ProfileAnswers> },
): Profile {
  const existing = getProfile(id);
  if (!existing) throw new Error('Profile not found');
  const db = getDb();
  const answers = normalizeAnswers({ ...existing.answers, ...(patch.answers || {}) });
  const facts = patch.facts ? withFactIds(patch.facts) : existing.facts;
  db.prepare(`
    UPDATE profiles SET
      name = ?, email = ?, headline = ?, location = ?, linkedin = ?, website = ?,
      answers = ?, facts = ?, updated_at = ?
    WHERE id = ?
  `).run(
    (patch.name ?? existing.name).trim(),
    (patch.email ?? existing.email).trim().toLowerCase(),
    (patch.headline ?? existing.headline).trim(),
    (patch.location ?? existing.location).trim(),
    patch.linkedin !== undefined ? patch.linkedin?.trim() || null : existing.linkedin || null,
    patch.website !== undefined ? patch.website?.trim() || null : existing.website || null,
    JSON.stringify(answers),
    JSON.stringify(facts),
    new Date().toISOString(),
    id,
  );
  return getProfile(id) as Profile;
}

export function listStartups(): StartupSummary[] {
  const db = getDb();
  return (db.prepare('SELECT * FROM startups ORDER BY name').all() as Record<string, unknown>[]).map(rowToStartup);
}

export function getStartup(id: string): StartupSummary | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM startups WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? rowToStartup(row) : null;
}

export function listStartupsWithFounders(): Startup[] {
  const startups = listStartups();
  const founders = listFounders();
  return startups.map((startup) => ({
    ...startup,
    founders: founders.filter((founder) => founder.startupId === startup.id).map((founder) => {
      const { startup: _startup, ...rest } = founder;
      return rest;
    }),
  }));
}

export function listFounders(): FounderWithStartup[] {
  const db = getDb();
  const startups = new Map(listStartups().map((startup) => [startup.id, startup]));
  return (db.prepare('SELECT * FROM founders ORDER BY name').all() as Record<string, unknown>[])
    .map((row) => {
      const founder = rowToFounder(row);
      const startup = startups.get(founder.startupId);
      return startup ? { ...founder, startup } : null;
    })
    .filter((founder): founder is FounderWithStartup => Boolean(founder));
}

export function getFounder(id: string): FounderWithStartup | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM founders WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  const founder = rowToFounder(row);
  const startup = getStartup(founder.startupId);
  return startup ? { ...founder, startup } : null;
}

export function getSavedIds(profileId: string): string[] {
  const db = getDb();
  return (db.prepare('SELECT founder_id FROM saved_people WHERE profile_id = ? ORDER BY created_at DESC').all(profileId) as { founder_id: string }[])
    .map((row) => row.founder_id);
}

export function isSaved(profileId: string, founderId: string): boolean {
  const db = getDb();
  return Boolean(db.prepare('SELECT 1 FROM saved_people WHERE profile_id = ? AND founder_id = ?').get(profileId, founderId));
}

export function toggleSaved(profileId: string, founderId: string): boolean {
  const db = getDb();
  if (isSaved(profileId, founderId)) {
    db.prepare('DELETE FROM saved_people WHERE profile_id = ? AND founder_id = ?').run(profileId, founderId);
    return false;
  }
  db.prepare('INSERT INTO saved_people (profile_id, founder_id, created_at) VALUES (?, ?, ?)').run(
    profileId,
    founderId,
    new Date().toISOString(),
  );
  return true;
}

export function addEvent(
  emailId: string,
  type: OutreachEvent['type'],
  detail = '',
  createdAt = new Date().toISOString(),
): OutreachEvent {
  const db = getDb();
  const event: OutreachEvent = {
    id: `event-${randomUUID()}`,
    emailId,
    type,
    detail,
    createdAt,
  };
  db.prepare('INSERT INTO events (id, email_id, type, detail, created_at) VALUES (?, ?, ?, ?, ?)').run(
    event.id,
    event.emailId,
    event.type,
    event.detail,
    event.createdAt,
  );
  return event;
}

export function listEvents(emailId: string): OutreachEvent[] {
  const db = getDb();
  return (db.prepare('SELECT * FROM events WHERE email_id = ? ORDER BY created_at ASC').all(emailId) as Record<string, unknown>[]).map(rowToEvent);
}

export function createEmail(input: EmailInput, logCreated = true): EmailDraft {
  const db = getDb();
  const id = `email-${randomUUID()}`;
  const now = input.createdAt || new Date().toISOString();
  const status = input.status || 'draft';
  db.prepare(`
    INSERT INTO emails (
      id, profile_id, founder_id, startup_id, subject, body, tone, variant, status,
      grounding, evidence, edited, test_artifact, demo, created_at, updated_at, sent_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.profileId,
    input.founderId,
    input.startupId,
    input.subject,
    input.body,
    input.tone,
    input.variant,
    status,
    JSON.stringify(input.grounding),
    JSON.stringify(input.evidence),
    input.edited ? 1 : 0,
    input.testArtifact || null,
    input.demo ? 1 : 0,
    now,
    now,
    input.sentAt || null,
  );
  if (logCreated) {
    addEvent(id, 'created', 'Draft created from your profile and public founder context.', now);
  }
  return getEmail(id) as EmailDraft;
}

export function getEmail(id: string): EmailDraft | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM emails WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? rowToEmail(row) : null;
}

export function updateEmail(
  id: string,
  patch: Partial<Pick<EmailInput, 'subject' | 'body' | 'tone' | 'variant' | 'grounding' | 'evidence' | 'status' | 'edited' | 'testArtifact' | 'sentAt'>>,
  event?: { type: OutreachEvent['type']; detail: string },
): EmailDraft {
  const existing = getEmail(id);
  if (!existing) throw new Error('Email not found');
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE emails SET
      subject = ?, body = ?, tone = ?, variant = ?, status = ?, grounding = ?,
      evidence = ?, edited = ?, test_artifact = ?, updated_at = ?, sent_at = ?
    WHERE id = ?
  `).run(
    patch.subject ?? existing.subject,
    patch.body ?? existing.body,
    patch.tone ?? existing.tone,
    patch.variant ?? existing.variant,
    patch.status ?? existing.status,
    JSON.stringify(patch.grounding ?? existing.grounding),
    JSON.stringify(patch.evidence ?? existing.evidence),
    (patch.edited ?? existing.edited) ? 1 : 0,
    patch.testArtifact !== undefined ? patch.testArtifact : existing.testArtifact || null,
    now,
    patch.sentAt !== undefined ? patch.sentAt : existing.sentAt || null,
    id,
  );
  if (event) addEvent(id, event.type, event.detail, now);
  return getEmail(id) as EmailDraft;
}

export function getOutreachItem(id: string): OutreachItem | null {
  const email = getEmail(id);
  if (!email) return null;
  const founder = getFounder(email.founderId);
  if (!founder) return null;
  const events = listEvents(id);
  return {
    ...email,
    founder,
    events,
    lastEvent: events[events.length - 1],
  };
}

export function listOutreach(profileId: string, status?: EmailStatus, limit?: number): OutreachItem[] {
  const db = getDb();
  const params: (string | number)[] = [profileId];
  let sql = 'SELECT * FROM emails WHERE profile_id = ?';
  if (status) {
    sql += ' AND status = ?';
    params.push(status);
  }
  sql += ' ORDER BY updated_at DESC';
  if (limit) {
    sql += ' LIMIT ?';
    params.push(limit);
  }
  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  return rows
    .map((row): OutreachItem | null => {
      const email = rowToEmail(row);
      const founder = getFounder(email.founderId);
      if (!founder) return null;
      const events = listEvents(email.id as string);
      return {
        ...email,
        founder,
        events,
        lastEvent: events[events.length - 1],
      };
    })
    .filter((item): item is OutreachItem => item !== null);
}

export function getStatsCounts(profileId: string): Record<string, number> {
  const db = getDb();
  const rows = db.prepare('SELECT status, COUNT(*) AS count FROM emails WHERE profile_id = ? GROUP BY status').all(profileId) as { status: string; count: number }[];
  const counts: Record<string, number> = {};
  for (const row of rows) counts[row.status] = Number(row.count);
  const sent = db.prepare('SELECT COUNT(*) AS count FROM emails WHERE profile_id = ? AND sent_at IS NOT NULL').get(profileId) as { count: number };
  counts.sent = Number(sent.count);
  return counts;
}

export function getDataCoverage(): DataCoverage {
  const startups = listStartups();
  const founders = listFounders();
  const total = Math.max(1, founders.length);
  const education = founders.filter((founder) => founder.education.length > 0).length;
  const companies = founders.filter((founder) => founder.pastCompanies.length > 0).length;
  const publicEmails = founders.filter((founder) => Boolean(founder.publicEmail)).length;
  const sourceSet = new Set<string>();
  for (const startup of startups) {
    for (const source of startup.sources) sourceSet.add(source.url);
  }
  for (const founder of founders) {
    for (const source of founder.sources) sourceSet.add(source.url);
  }
  let domainsMxChecked = 0;
  try {
    const reportPath = referencePath('email-report.json');
    if (fs.existsSync(reportPath)) {
      const report = JSON.parse(fs.readFileSync(reportPath, 'utf8')) as { domainsChecked?: number };
      domainsMxChecked = Number(report.domainsChecked || 0);
    }
  } catch {
    domainsMxChecked = 0;
  }
  return {
    startups: startups.length,
    founders: founders.length,
    educationCoverage: Math.round((education / total) * 100),
    companyCoverage: Math.round((companies / total) * 100),
    publicEmailCoverage: Math.round((publicEmails / total) * 100),
    domainsMxChecked,
    sources: sourceSet.size,
  };
}

export function getFinderCache(domain: string): { payload: unknown; checkedAt: string } | null {
  const db = getDb();
  const row = db.prepare('SELECT payload, checked_at FROM email_finder_cache WHERE domain = ?').get(domain) as
    | { payload: string; checked_at: string }
    | undefined;
  if (!row) return null;
  return { payload: parseJson<unknown>(row.payload, null), checkedAt: row.checked_at };
}

export function setFinderCache(domain: string, payload: unknown): void {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare('INSERT OR REPLACE INTO email_finder_cache (domain, payload, checked_at) VALUES (?, ?, ?)').run(
    domain,
    JSON.stringify(payload),
    now,
  );
}

export function resetDemoWorkspace(): Profile {
  const db = getDb();
  const profile = getProfile(DEMO_PROFILE_ID);
  if (!profile) {
    seedDemoProfile(db);
  }
  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM events WHERE email_id IN (SELECT id FROM emails WHERE profile_id = ?)').run(DEMO_PROFILE_ID);
    db.prepare('DELETE FROM emails WHERE profile_id = ?').run(DEMO_PROFILE_ID);
    db.prepare('DELETE FROM saved_people WHERE profile_id = ?').run(DEMO_PROFILE_ID);
    db.prepare(`
      UPDATE profiles SET
        name = ?, email = ?, headline = ?, location = ?, linkedin = ?, website = ?,
        answers = ?, facts = ?, is_demo = 1, updated_at = ?
      WHERE id = ?
    `).run(
      DEMO_PROFILE_INPUT.name,
      DEMO_PROFILE_INPUT.email,
      DEMO_PROFILE_INPUT.headline,
      DEMO_PROFILE_INPUT.location,
      DEMO_PROFILE_INPUT.linkedin,
      DEMO_PROFILE_INPUT.website,
      JSON.stringify(DEMO_PROFILE_INPUT.answers),
      JSON.stringify(DEMO_PROFILE_INPUT.facts),
      new Date().toISOString(),
      DEMO_PROFILE_ID,
    );
    db.prepare('DELETE FROM app_meta WHERE key = ?').run('demo_seeded_v1');
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  ensureDemoEmails(getDb());
  return getProfile(DEMO_PROFILE_ID) as Profile;
}

export function closeDatabase(): void {
  if (database) {
    database.close();
    database = null;
  }
}

export { DEMO_PROFILE_ID };
