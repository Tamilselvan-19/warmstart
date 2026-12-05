import { resolveMx } from 'node:dns/promises';
import type {
  EmailFinderCandidate,
  EmailFinderResult,
  FounderWithStartup,
  StartupSummary,
} from '../../shared/types';
import { isEmail, unique } from './text';

const PUBLIC_PAGE_PATHS = ['', '/contact', '/about'];
const FETCH_TIMEOUT_MS = 5500;
const MAX_PUBLIC_PAGES = 3;
const UA = 'Warmstart/1.0 (Proofr assignment; public contact discovery; no bulk crawling)';

export interface MxResult {
  valid: boolean;
  records: string[];
  error?: string;
}

export async function checkMx(domain: string): Promise<MxResult> {
  const normalized = domain.trim().toLowerCase();
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(normalized) || normalized.includes('..')) {
    return { valid: false, records: [], error: 'Invalid domain' };
  }
  if (normalized === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(normalized)) {
    return { valid: false, records: [], error: 'Unsafe domain' };
  }
  try {
    const records = await resolveMx(normalized);
    const sorted = records
      .sort((a, b) => a.priority - b.priority)
      .map((record) => record.exchange.replace(/\.$/, ''));
    return { valid: sorted.length > 0, records: sorted, error: sorted.length ? undefined : 'No MX records' };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    return {
      valid: false,
      records: [],
      error: code === 'ENOTFOUND' ? 'Domain not found' : code === 'ENODATA' ? 'No MX records' : 'MX lookup failed',
    };
  }
}

function nameParts(name: string): { first: string; last: string; initial: string } {
  const parts = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z\s'-]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  const first = (parts[0] || '').toLowerCase().replace(/[^a-z]/g, '');
  const last = (parts[parts.length - 1] || '').toLowerCase().replace(/[^a-z]/g, '');
  return { first, last, initial: first.charAt(0) };
}

export function generateEmailCandidates(name: string, domain: string): EmailFinderCandidate[] {
  const { first, last, initial } = nameParts(name);
  if (!first || !last) return [];
  if (first === last) {
    return [
      {
        email: `${first}@${domain}`,
        pattern: 'first',
        confidence: 48,
        syntaxValid: isEmail(`${first}@${domain}`),
        status: 'candidate' as const,
      },
    ];
  }
  const patterns: { email: string; pattern: string; confidence: number }[] = [
    { email: `${first}.${last}@${domain}`, pattern: 'first.last', confidence: 58 },
    { email: `${first}@${domain}`, pattern: 'first', confidence: 48 },
    { email: `${first}${last}@${domain}`, pattern: 'firstlast', confidence: 42 },
    { email: `${initial}.${last}@${domain}`, pattern: 'f.last', confidence: 32 },
    { email: `${first}_${last}@${domain}`, pattern: 'first_last', confidence: 26 },
    { email: `${first}.${initial}@${domain}`, pattern: 'first.l', confidence: 22 },
    { email: `${last}.${first}@${domain}`, pattern: 'last.first', confidence: 18 },
  ];
  return patterns.map((pattern) => ({
    email: pattern.email,
    pattern: pattern.pattern,
    confidence: pattern.confidence,
    syntaxValid: isEmail(pattern.email),
    status: 'candidate' as const,
  }));
}

function safeDomain(domain: string): boolean {
  const normalized = domain.trim().toLowerCase();
  return (
    /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(normalized) &&
    !normalized.includes('..') &&
    !normalized.includes('localhost') &&
    !/^\d+\.\d+\.\d+\.\d+$/.test(normalized)
  );
}

async function fetchWithTimeout(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml' },
      redirect: 'follow',
    });
    if (!response.ok) return null;
    const type = response.headers.get('content-type') || '';
    if (!type.includes('text/html') && !type.includes('text/plain')) return null;
    const text = await response.text();
    return text.slice(0, 300_000);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function extractEmailsFromHtml(html: string, domain: string): { email: string; source: string }[] {
  const decoded = html
    .replace(/&#64;/g, '@')
    .replace(/&commat;/g, '@')
    .replace(/\s+/g, ' ');
  const matches = decoded.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [];
  const blocked = /\.(png|jpg|jpeg|webp|svg|gif)$/i;
  const noise = /(example\.com|sentry|wixpress|cloudflare|domain\.com|email\.com|yourdomain|placeholder|support@sentry|no-?reply)/i;
  return unique(
    matches
      .map((email) => email.toLowerCase())
      .filter((email) => !blocked.test(email) && !noise.test(email) && isEmail(email))
      .filter((email) => email.endsWith(`@${domain}`) || email.includes(`@${domain}`)),
  ).map((email) => ({ email, source: `Public page on ${domain}` }));
}

export async function findPublicInboxes(domain: string): Promise<{ email: string; source: string }[]> {
  if (!safeDomain(domain)) return [];
  const pages = PUBLIC_PAGE_PATHS.slice(0, MAX_PUBLIC_PAGES);
  const results = await Promise.allSettled(
    pages.map(async (page) => {
      const html = await fetchWithTimeout(`https://${domain}${page}`);
      return html ? extractEmailsFromHtml(html, domain) : [];
    }),
  );
  const emails = results.flatMap((result) => (result.status === 'fulfilled' ? result.value : []));
  return unique(emails.map((item) => item.email))
    .slice(0, 8)
    .map((email) => emails.find((item) => item.email === email) || { email, source: `Public page on ${domain}` });
}

function matchConfidence(candidate: EmailFinderCandidate, mx: MxResult): number {
  if (!mx.valid) return 0;
  const boost = 8;
  return Math.min(72, candidate.confidence + boost);
}

export async function findEmailRoutes(
  founder: FounderWithStartup,
  startup: StartupSummary,
): Promise<EmailFinderResult> {
  const domain = startup.domain.trim().toLowerCase();
  const mx = await checkMx(domain);
  const publicEmails = mx.valid ? await findPublicInboxes(domain) : [];
  const generated = generateEmailCandidates(founder.name, domain).map((candidate) => ({
    ...candidate,
    confidence: matchConfidence(candidate, mx),
  }));

  if (founder.publicEmail && isEmail(founder.publicEmail)) {
    generated.unshift({
      email: founder.publicEmail,
      pattern: 'public',
      confidence: 92,
      syntaxValid: true,
      status: 'public',
    });
  }

  const notes = [
    'Patterns are hypotheses, not verified inboxes. MX only proves the domain accepts mail.',
    'We never send to a founder from this tool. Test sends are restricted to your own email address.',
    'For a real campaign, verify each address with a paid verifier and send from a warmed domain.',
  ];
  if (!mx.valid) {
    notes.unshift('This domain has no valid MX record. Do not send to these candidates.');
  }
  if (publicEmails.length) {
    notes.push('Generic inboxes found on public pages are company contact routes, not the founder’s personal address.');
  }

  return {
    founderId: founder.id,
    domain,
    mx,
    candidates: generated.sort((a, b) => b.confidence - a.confidence),
    publicEmails,
    checkedAt: new Date().toISOString(),
    notes,
  };
}
