export type FactType =
  | 'education'
  | 'company'
  | 'skill'
  | 'interest'
  | 'achievement'
  | 'location'
  | 'project';

export type Tone = 'warm' | 'direct' | 'curious';

export interface Fact {
  id: string;
  type: FactType;
  label: string;
  detail?: string;
  source: 'cv' | 'manual' | 'answer' | 'demo';
  confidence?: number;
}

export interface ProfileAnswers {
  superpower: string;
  lookingFor: string;
  sectors: string[];
  locations: string[];
  stages: string[];
  tone: Tone;
  dealbreaker?: string;
}

export interface Profile {
  id: string;
  name: string;
  email: string;
  headline: string;
  location: string;
  linkedin?: string;
  website?: string;
  answers: ProfileAnswers;
  facts: Fact[];
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface SourceRef {
  label: string;
  url: string;
}

export interface Startup {
  id: string;
  name: string;
  domain: string;
  website: string;
  sector: string;
  subsector: string;
  stage: string;
  location: string;
  founded: number;
  headcount: string;
  description: string;
  whyNow: string;
  conversationHooks: string[];
  careersUrl: string;
  publicEmail?: string | null;
  sources: SourceRef[];
  founders?: Founder[];
}

export type StartupSummary = Omit<Startup, 'founders'>;

export interface Founder {
  id: string;
  startupId: string;
  name: string;
  role: string;
  bio: string;
  location: string;
  education: string[];
  pastCompanies: string[];
  skills: string[];
  interests: string[];
  linkedin?: string | null;
  twitter?: string | null;
  sources: SourceRef[];
  publicEmail?: string | null;
  emailStatus?: 'public' | 'pattern' | 'unknown';
  emailPattern?: string | null;
  emailConfidence?: number | null;
}

export interface FounderWithStartup extends Founder {
  startup: StartupSummary;
}

export type MatchDimension =
  | 'education'
  | 'company'
  | 'skills'
  | 'sector'
  | 'location'
  | 'stage';

export interface MatchReason {
  type: MatchDimension | 'none';
  label: string;
  detail: string;
  evidence: string[];
}

export interface MatchBreakdownItem {
  key: MatchDimension;
  label: string;
  score: number;
  max: number;
  detail: string;
  matched: string[];
}

export type MatchBand = 'strong' | 'good' | 'fair' | 'low';

export interface MatchResult {
  founderId: string;
  score: number;
  band: MatchBand;
  reasons: MatchReason[];
  breakdown: MatchBreakdownItem[];
  shared: {
    schools: string[];
    companies: string[];
    skills: string[];
    sectors: string[];
    location?: string;
    stage?: string;
  };
}

export interface FounderListItem {
  founder: FounderWithStartup;
  match: MatchResult;
  saved: boolean;
}

export type EmailStatus =
  | 'draft'
  | 'test_sent'
  | 'replied'
  | 'meeting'
  | 'bounced'
  | 'archived';

export interface Evidence {
  id: string;
  label: string;
  type: 'profile' | 'profile_fact' | 'founder_fact' | 'startup_fact' | 'answer';
  sourceUrl?: string;
}

export interface GroundedLine {
  text: string;
  evidence: Evidence[];
}

export interface EmailDraft {
  id?: string;
  profileId?: string;
  founderId: string;
  startupId: string;
  subject: string;
  body: string;
  tone: Tone;
  variant: number;
  grounding: GroundedLine[];
  evidence: Evidence[];
  status: EmailStatus;
  edited: boolean;
  createdAt?: string;
  updatedAt?: string;
  sentAt?: string | null;
  testArtifact?: string | null;
}

export interface OutreachEvent {
  id: string;
  emailId: string;
  type:
    | 'created'
    | 'edited'
    | 'regenerated'
    | 'test_sent'
    | 'test_simulated'
    | 'replied'
    | 'meeting'
    | 'bounced'
    | 'note'
    | 'archived';
  detail: string;
  createdAt: string;
}

export interface OutreachItem extends EmailDraft {
  founder: FounderWithStartup;
  events: OutreachEvent[];
  lastEvent?: OutreachEvent;
}

export interface Stats {
  totalFounders: number;
  totalStartups: number;
  strongMatches: number;
  saved: number;
  drafts: number;
  testSends: number;
  replies: number;
  meetings: number;
  replyRate: number;
  sectors: { name: string; count: number }[];
  recent: OutreachItem[];
}

export interface Meta {
  sectors: string[];
  locations: string[];
  stages: string[];
  tones: Tone[];
}

export interface EmailPreview {
  subjectOptions: string[];
  personalisation: {
    sharedSchool: boolean;
    sharedCompany: boolean;
    sectorInterest: boolean;
    specificHook: boolean;
    clearAsk: boolean;
    under150Words: boolean;
  };
  wordCount: number;
  readingSeconds: number;
}

export interface DraftWithPreview {
  draft: EmailDraft;
  preview: EmailPreview;
}

export interface EmailFinderCandidate {
  email: string;
  pattern: string;
  confidence: number;
  syntaxValid: boolean;
  status: 'candidate' | 'public' | 'invalid';
}

export interface EmailFinderResult {
  founderId: string;
  domain: string;
  mx: {
    valid: boolean;
    records: string[];
    error?: string;
  };
  candidates: EmailFinderCandidate[];
  publicEmails: { email: string; source: string }[];
  checkedAt: string;
  notes: string[];
}

export interface EmailReportRow {
  startup: string;
  domain: string;
  mxValid: boolean;
  records: number;
  checkedAt: string;
  error?: string;
  provider?: string;
  exchanges?: string[];
}

export interface EmailReport {
  generatedAt: string;
  domainsChecked: number;
  mxValid: number;
  mxMissing: number;
  rows: EmailReportRow[];
}

export interface MailStatus {
  mode: 'smtp' | 'simulated';
  configured: boolean;
  from?: string;
  host?: string;
  testRecipientRule: string;
}

export interface DataCoverage {
  startups: number;
  founders: number;
  educationCoverage: number;
  companyCoverage: number;
  publicEmailCoverage: number;
  domainsMxChecked: number;
  sources: number;
}

export interface DraftBundle {
  draft: EmailDraft;
  preview: EmailPreview;
  subjectOptions: string[];
}

export interface FounderListResponse {
  items: FounderListItem[];
  total: number;
  bandCounts: Record<MatchBand, number>;
  savedCount: number;
}

export interface FounderDetailResponse {
  founder: FounderWithStartup;
  match: MatchResult;
  saved: boolean;
  emails: EmailDraft[];
}

export interface TestSendResult {
  ok: boolean;
  mode: 'smtp' | 'simulated';
  recipient: string;
  message: string;
  artifact?: string | null;
  draft: EmailDraft;
}

export interface BootstrapResponse {
  profile: Profile;
  demoProfileId: string;
  isDemo: boolean;
  meta: Meta;
  coverage: DataCoverage;
  mail: MailStatus;
  stats: Stats;
  coverageNote?: string;
}

export interface OutreachResponse {
  items: OutreachItem[];
  counts: Partial<Record<EmailStatus, number>> & { sent?: number };
}
