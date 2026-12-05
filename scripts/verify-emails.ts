/**
 * Real MX verification for the curated startup domains.
 *
 * This is deliberately conservative: it only asks public DNS whether a domain
 * publishes mail exchangers. It does not probe SMTP, guess mailboxes or contact
 * anyone. The resulting report powers the "domains MX-checked" coverage stat.
 *
 * Usage: npm run verify:emails
 */
import { promises as dns } from 'node:dns';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { EmailReport, EmailReportRow } from '../shared/types';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'data');
const DATASET = path.join(DATA_DIR, 'startups.json');
const REPORT = path.join(DATA_DIR, 'email-report.json');
const CONCURRENCY = 6;

interface StartupSeed {
  name: string;
  domain: string;
}

function guessProvider(exchanges: string[]): string | undefined {
  const joined = exchanges.join(' ').toLowerCase();
  if (joined.includes('google') || joined.includes('googlemail')) return 'Google Workspace';
  if (joined.includes('outlook') || joined.includes('protection.outlook')) return 'Microsoft 365';
  if (joined.includes('zoho')) return 'Zoho Mail';
  if (joined.includes('cloudflare')) return 'Cloudflare Email Routing';
  if (joined.includes('amazonaws') || joined.includes('ses')) return 'Amazon SES';
  if (joined.includes('gandi')) return 'Gandi';
  if (joined.includes('qq.com')) return 'Tencent Exmail';
  if (joined.includes('yandex')) return 'Yandex';
  return undefined;
}

async function checkDomain(startup: StartupSeed): Promise<EmailReportRow> {
  const checkedAt = new Date().toISOString();
  try {
    const records = (await dns.resolveMx(startup.domain))
      .slice()
      .sort((a, b) => a.priority - b.priority);
    return {
      startup: startup.name,
      domain: startup.domain,
      mxValid: records.length > 0,
      records: records.length,
      checkedAt,
      provider: guessProvider(records.map((record) => record.exchange)),
      exchanges: records.map((record) => record.exchange),
    };
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? String((error as NodeJS.ErrnoException).code) : 'DNS_ERROR';
    return {
      startup: startup.name,
      domain: startup.domain,
      mxValid: false,
      records: 0,
      checkedAt,
      error: code,
    };
  }
}

async function pool<T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  async function run(): Promise<void> {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => run()));
  return results;
}

async function main(): Promise<void> {
  const raw = JSON.parse(fs.readFileSync(DATASET, 'utf8')) as { startups: StartupSeed[] };
  const unique = new Map<string, StartupSeed>();
  for (const startup of raw.startups) {
    const domain = startup.domain.trim().toLowerCase();
    if (domain && !unique.has(domain)) unique.set(domain, { ...startup, domain });
  }

  const startups = [...unique.values()].sort((a, b) => a.domain.localeCompare(b.domain));
  console.log(`Checking MX for ${startups.length} unique domains...`);
  const rows = await pool(startups, CONCURRENCY, checkDomain);
  const mxValid = rows.filter((row) => row.mxValid).length;
  const mxMissing = rows.length - mxValid;

  const report = {
    generatedAt: new Date().toISOString(),
    method: 'Node dns.promises.resolveMx. Public DNS only. No SMTP probe, mailbox check or message sent.',
    domainsChecked: rows.length,
    mxValid,
    mxMissing,
    rows,
    cost: {
      dnsLookups: 0,
      paidVerifierFor1000: 'roughly $3-$15 at $0.003-$0.015 per verification (vendor-dependent)',
      note: 'MX validity proves a domain can receive mail. It does not prove a person or inbox exists.',
    },
    note: 'A missing MX record is not always fatal: some domains fall back to an A record. Warmstart labels it as unverified rather than guessing.',
  } satisfies EmailReport & { method: string; cost: Record<string, unknown>; note: string };

  fs.writeFileSync(REPORT, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  console.log('');
  console.log(`  domains checked   ${rows.length}`);
  console.log(`  MX valid          ${mxValid}`);
  console.log(`  MX missing        ${mxMissing}`);
  console.log(`  report            ${path.relative(ROOT, REPORT)}`);
  console.log('');
  for (const row of rows) {
    const mark = row.mxValid ? 'OK ' : '-- ';
    console.log(`  ${mark} ${row.domain.padEnd(28)} ${row.records || 0} record(s)${row.error ? `  (${row.error})` : ''}`);
  }
  console.log('');
  console.log('Reminder: MX validity is domain-level. It does not verify a founder address.');
}

main().catch((error) => {
  console.error('MX verification failed:', error);
  process.exitCode = 1;
});
