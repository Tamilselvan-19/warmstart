import type {
  EmailDraft,
  EmailPreview,
  Evidence,
  Fact,
  FounderWithStartup,
  GroundedLine,
  MatchResult,
  Profile,
  StartupSummary,
  Tone,
} from '../../shared/types';
import { canonicalCompany, canonicalSchool } from './canonical';
import { scoreMatch } from './match';
import { firstName, prettyList, sanitizeHeader, truncate, unique, wordCount } from './text';

export interface GeneratedEmail {
  draft: EmailDraft;
  subjectOptions: string[];
  preview: EmailPreview;
}

function articleFor(word: string): string {
  return /^[aeiou]/i.test(word.trim()) ? 'an' : 'a';
}

function lowerFirst(value: string): string {
  if (!value) return value;
  if (/^[A-Z]{2,}/.test(value)) return value;
  return value.charAt(0).toLowerCase() + value.slice(1);
}

function roleFromFact(fact: Fact | undefined): string | null {
  if (!fact?.detail) return null;
  const role = fact.detail.split('·')[0].split('|')[0].trim();
  if (!role || role.length > 48) return null;
  return role;
}

function lookingForSentence(profile: Profile): string {
  const raw = (profile.answers.lookingFor || '').trim();
  if (!raw) return 'I am exploring founding product roles at early-stage companies.';
  if (/^I(\s|'|’)/i.test(raw)) return raw.endsWith('.') ? raw : `${raw}.`;
  if (/^(a|an|the)\s/i.test(raw)) return `I'm looking for ${lowerFirst(raw)}${raw.endsWith('.') ? '' : '.'}`;
  return `I'm looking for ${lowerFirst(raw)}${raw.endsWith('.') ? '' : '.'}`;
}

function profileCompanyFact(profile: Profile, company: string): Fact | undefined {
  return profile.facts.find(
    (fact) => fact.type === 'company' && canonicalCompany(fact.label) === company,
  );
}

function profileSchoolFact(profile: Profile, school: string): Fact | undefined {
  return profile.facts.find(
    (fact) => fact.type === 'education' && canonicalSchool(fact.label) === school,
  );
}

function sourceForFounder(founder: FounderWithStartup): string | undefined {
  return founder.sources?.[0]?.url || founder.startup.sources?.[0]?.url;
}

function sourceForStartup(startup: StartupSummary): string | undefined {
  return startup.sources?.[0]?.url;
}

function evidenceForProfile(profile: Profile, factType: Fact['type'], canonical: string): Evidence | null {
  if (factType === 'company') {
    const fact = profileCompanyFact(profile, canonical);
    return fact
      ? { id: `profile:fact:${fact.id}`, label: `You at ${canonical}`, type: 'profile_fact' }
      : { id: `profile:company:${canonical}`, label: `Your time at ${canonical}`, type: 'profile_fact' };
  }
  if (factType === 'education') {
    const fact = profileSchoolFact(profile, canonical);
    return fact
      ? { id: `profile:fact:${fact.id}`, label: `You at ${canonical}`, type: 'profile_fact' }
      : { id: `profile:school:${canonical}`, label: `Your time at ${canonical}`, type: 'profile_fact' };
  }
  return null;
}

function founderEvidence(
  founder: FounderWithStartup,
  type: 'education' | 'company',
  value: string,
): Evidence {
  return {
    id: `founder:${founder.id}:${type}:${value}`,
    label:
      type === 'education'
        ? `${founder.name} studied at ${value}`
        : `${founder.name} spent time at ${value}`,
    type: 'founder_fact',
    sourceUrl: sourceForFounder(founder),
  };
}

function startupEvidence(
  startup: StartupSummary,
  hook: string,
  index: number,
): Evidence {
  return {
    id: `startup:${startup.id}:hook:${index}`,
    label: `${startup.name}: ${hook}`,
    type: 'startup_fact',
    sourceUrl: sourceForStartup(startup),
  };
}

function buildSubjectOptions(
  profile: Profile,
  founder: FounderWithStartup,
  match: MatchResult,
  hook: string,
): string[] {
  const first = firstName(founder.name);
  const anchor =
    match.shared.schools[0] ||
    match.shared.companies[0] ||
    match.shared.sectors[0] ||
    founder.startup.sector;
  const options = [
    `${anchor} → ${founder.startup.name}`,
    `${first}, quick question about ${founder.startup.name}`,
    `How ${founder.startup.name} is thinking about ${truncate(hook, 38)}`,
    `${profile.name.split(' ')[0]} → ${founder.startup.name}`,
  ].map(sanitizeHeader);
  return unique(options).filter((subject) => subject.length >= 8 && subject.length <= 78).slice(0, 3);
}

function chooseSubject(tone: Tone, options: string[]): string {
  if (tone === 'direct') return options[1] || options[0];
  if (tone === 'curious') return options[2] || options[0];
  return options[0];
}

function bridgeFor(
  profile: Profile,
  founder: FounderWithStartup,
  match: MatchResult,
): { text: string; evidence: Evidence[] } | null {
  const company = match.shared.companies[0];
  const school = match.shared.schools[0];
  const evidence: Evidence[] = [];

  if (company) {
    const fact = profileCompanyFact(profile, company);
    const role = roleFromFact(fact);
    const companyEvidence = evidenceForProfile(profile, 'company', company);
    if (companyEvidence) evidence.push(companyEvidence);
    evidence.push(founderEvidence(founder, 'company', company));
    const roleClause = role ? ` — I was there as a ${role}` : '';
    if (school) {
      const schoolEvidence = evidenceForProfile(profile, 'education', school);
      if (schoolEvidence) evidence.push(schoolEvidence);
      evidence.push(founderEvidence(founder, 'education', school));
      return {
        text: `We've both spent time at ${company}${roleClause}, and I'm also ${articleFor(school)} ${school} alum.`,
        evidence,
      };
    }
    return {
      text: `We've both spent time at ${company}${roleClause}.`,
      evidence,
    };
  }

  if (school) {
    const schoolEvidence = evidenceForProfile(profile, 'education', school);
    if (schoolEvidence) evidence.push(schoolEvidence);
    evidence.push(founderEvidence(founder, 'education', school));
    return {
      text: `I'm also ${articleFor(school)} ${school} alum.`,
      evidence,
    };
  }

  if (match.shared.skills.length) {
    const skills = prettyList(match.shared.skills.slice(0, 2));
    return {
      text: `It looks like we've both worked close to ${skills}, which is part of why ${founder.startup.name} stood out.`,
      evidence: match.shared.skills.slice(0, 2).map((skill) => ({
        id: `profile:skill:${skill}`,
        label: `Your work around ${skill}`,
        type: 'profile_fact' as const,
      })),
    };
  }

  if (match.shared.sectors.length) {
    return {
      text: `I've been exploring ${prettyList(match.shared.sectors)} problems, which is part of why ${founder.startup.name} caught my attention.`,
      evidence: match.shared.sectors.map((sector) => ({
        id: `profile:sector:${sector}`,
        label: `Your interest in ${sector}`,
        type: 'profile_fact' as const,
      })),
    };
  }

  return null;
}

function sectorWord(sector: string): string {
  const keepCase: Record<string, string> = { AI: 'AI', SaaS: 'SaaS', B2B: 'B2B', D2C: 'D2C' };
  return keepCase[sector] || sector.toLowerCase();
}

function openingFor(
  tone: Tone,
  variant: number,
  startup: StartupSummary,
  hook: string,
): string {
  const sector = sectorWord(startup.sector);
  const warm =
    variant % 3 === 0
      ? `I came across ${startup.name} while mapping ${sector} teams in India. What stood out: ${hook}.`
      : variant % 3 === 1
        ? `I've been spending time mapping ${sector} teams in India, and ${startup.name} kept coming up. The part that stood out: ${hook}.`
        : `${startup.name} showed up on my shortlist while I was mapping ${sector} teams in India. The detail that made me stop: ${hook}.`;
  const direct =
    variant % 3 === 0
      ? `${startup.name} is on my shortlist because of ${hook}.`
      : variant % 3 === 1
        ? `I'm reaching out because ${startup.name} is working on ${hook}, which is exactly the kind of problem I want to be close to.`
        : `Short version: ${startup.name} is on my shortlist because of ${hook}.`;
  const curious =
    variant % 3 === 0
      ? `One thing I keep coming back to at ${startup.name}: ${hook}.`
      : variant % 3 === 1
        ? `I have a question about ${startup.name}: how are you approaching ${hook}?`
        : `I've been trying to understand how ${startup.name} is thinking about ${hook}.`;
  return tone === 'direct' ? direct : tone === 'curious' ? curious : warm;
}

function valueFor(
  profile: Profile,
  founder: FounderWithStartup,
  match: MatchResult,
  hook: string,
): { text: string; evidence: Evidence[] } {
  const sectorMatch = match.shared.sectors.length > 0;
  const startup = founder.startup;
  const looking = lookingForSentence(profile);
  const sectorEvidence = match.shared.sectors.map((sector) => ({
    id: `profile:sector:${sector}`,
    label: `Your interest in ${sector}`,
    type: 'profile_fact' as const,
  }));
  const answerEvidence: Evidence = {
    id: 'profile:answer:lookingFor',
    label: 'What you are looking for',
    type: 'answer',
  };
  const startupEvidenceItem = startupEvidence(startup, hook, 0);

  if (sectorMatch) {
    return {
      text: `${looking.replace(/\.$/, '')}, and ${prettyList(match.shared.sectors)} ${match.shared.sectors.length > 1 ? 'are' : 'is'} already on my shortlist — ${startup.name}'s work on ${hook} is exactly the kind of problem I want to understand better.`,
      evidence: [answerEvidence, ...sectorEvidence, startupEvidenceItem],
    };
  }

  const currentSectors = profile.answers.sectors?.slice(0, 2) || [];
  const sectorPhrase = currentSectors.length ? `across ${prettyList(currentSectors)}` : 'across consumer and B2B products';
  return {
    text: `${looking.replace(/\.$/, '')}. I'm exploring ${sectorPhrase}, and I'd like to understand how ${startup.name} is approaching ${hook}.`,
    evidence: [answerEvidence, startupEvidenceItem],
  };
}

function askFor(tone: Tone, hook: string): string {
  if (tone === 'direct') return 'Would a 15-minute chat next week be useful?';
  if (tone === 'curious') {
    return `Would you be open to a 15-minute conversation? I'm trying to understand ${hook} from people who are actually building it.`;
  }
  return `Would you be open to a 15-minute chat in the next week? I'd love to hear how you're thinking about ${hook}.`;
}

function introFor(tone: Tone, profile: Profile, startup: StartupSummary): string {
  const headline = profile.headline || 'a builder exploring startup roles';
  if (tone === 'curious') {
    return `I'm ${profile.name} — ${headline}. I've been looking at ${sectorWord(startup.sector)} teams in India.`;
  }
  return tone === 'direct'
    ? `I'm ${profile.name}, ${headline}.`
    : `I'm ${profile.name} — ${headline}.`;
}

export function previewFor(
  profile: Profile,
  founder: FounderWithStartup,
  body: string,
  subjectOptions: string[] = [],
): EmailPreview {
  const match = scoreMatch(profile, founder);
  const hooks = founder.startup.conversationHooks?.length
    ? founder.startup.conversationHooks
    : [founder.startup.description];
  const words = wordCount(body);
  return {
    subjectOptions,
    personalisation: {
      sharedSchool: match.shared.schools.length > 0,
      sharedCompany: match.shared.companies.length > 0,
      sectorInterest: match.shared.sectors.length > 0,
      specificHook: hooks.some((hook) => body.includes(hook.slice(0, 24))),
      clearAsk: /15-minute|15 minute/i.test(body),
      under150Words: words <= 150,
    },
    wordCount: words,
    readingSeconds: Math.max(15, Math.ceil((words / 200) * 60)),
  };
}

export function generateEmail(
  profile: Profile,
  founder: FounderWithStartup,
  startup: StartupSummary,
  tone: Tone = 'warm',
  variant = 0,
): GeneratedEmail {
  const match = scoreMatch(profile, founder);
  const safeVariant = Number.isFinite(variant) ? Math.abs(Math.floor(variant)) : 0;
  const hooks = startup.conversationHooks?.length
    ? startup.conversationHooks
    : [startup.description];
  const hook = hooks[safeVariant % hooks.length];
  const first = firstName(founder.name);
  const subjectOptions = buildSubjectOptions(profile, founder, match, hook);
  const subject = chooseSubject(tone, subjectOptions);

  const lines: GroundedLine[] = [];
  const nameEvidence: Evidence = { id: 'profile:name', label: 'Your name', type: 'profile' };
  const headlineEvidence: Evidence = { id: 'profile:headline', label: 'Your headline', type: 'profile' };
  const answerEvidence: Evidence = {
    id: 'profile:answer:lookingFor',
    label: 'What you are looking for',
    type: 'answer',
  };

  lines.push({ text: `Hi ${first},`, evidence: [] });
  lines.push({
    text: introFor(tone, profile, startup),
    evidence: [nameEvidence, headlineEvidence],
  });
  lines.push({
    text: openingFor(tone, safeVariant, startup, hook),
    evidence: [startupEvidence(startup, hook, safeVariant % Math.max(1, startup.conversationHooks?.length || 1))],
  });

  const bridge = bridgeFor(profile, founder, match);
  if (bridge) lines.push(bridge);

  const value = valueFor(profile, founder, match, hook);
  lines.push(value);
  lines.push({
    text: askFor(tone, hook),
    evidence: [answerEvidence],
  });
  lines.push({
    text: `Thanks,\n${profile.name}`,
    evidence: [nameEvidence],
  });

  const body = lines.map((line) => line.text).join('\n\n');
  const evidence = uniqueEvidence(lines.flatMap((line) => line.evidence));
  const preview = previewFor(profile, founder, body, subjectOptions);

  const draft: EmailDraft = {
    profileId: profile.id,
    founderId: founder.id,
    startupId: startup.id,
    subject,
    body,
    tone,
    variant: safeVariant,
    grounding: lines,
    evidence,
    status: 'draft',
    edited: false,
  };

  return { draft, subjectOptions, preview };
}

function uniqueEvidence(items: Evidence[]): Evidence[] {
  const seen = new Set<string>();
  const result: Evidence[] = [];
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

export function validateDraft(subject: string, body: string): string[] {
  const errors: string[] = [];
  if (!subject.trim()) errors.push('Subject is empty.');
  if (subject.length > 120) errors.push('Subject is too long (max 120 characters).');
  if (/[\r\n]/.test(subject)) errors.push('Subject cannot contain line breaks.');
  if (!body.trim()) errors.push('Body is empty.');
  if (body.trim().length < 40) errors.push('Body is too short to be a real email.');
  if (body.length > 4000) errors.push('Body is too long (max 4,000 characters).');
  if (/\{\{?\s*[a-zA-Z0-9_]+\s*\}?\}/.test(subject + body)) {
    errors.push('There is an unresolved placeholder in the draft.');
  }
  if (/\b(undefined|null|NaN)\b/.test(subject + body)) {
    errors.push('The draft contains an empty value.');
  }
  return errors;
}
