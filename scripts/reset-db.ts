/**
 * Reset the local workspace.
 *
 *   npm run db:reset          # restore the demo profile, drafts, saves and events
 *   npm run db:reset -- --all # also delete any profiles created during onboarding
 *
 * The curated startup/founder tables are never deleted. They are re-seeded from
 * data/startups.json when the database is first created.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEMO_PROFILE_ID, getDb, resetDemoWorkspace } from '../server/db';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUTBOX = path.join(ROOT, 'data', 'outbox');

const all = process.argv.includes('--all');
resetDemoWorkspace();

const db = getDb();
if (all) {
  db.prepare(
    'DELETE FROM events WHERE email_id IN (SELECT id FROM emails WHERE profile_id != ?)',
  ).run(DEMO_PROFILE_ID);
  db.prepare('DELETE FROM emails WHERE profile_id != ?').run(DEMO_PROFILE_ID);
  db.prepare('DELETE FROM saved_people WHERE profile_id != ?').run(DEMO_PROFILE_ID);
  db.prepare('DELETE FROM profiles WHERE id != ?').run(DEMO_PROFILE_ID);
}

if (fs.existsSync(OUTBOX)) {
  for (const entry of fs.readdirSync(OUTBOX)) {
    if (entry.endsWith('.eml')) fs.rmSync(path.join(OUTBOX, entry), { force: true });
  }
}

const counts = {
  profiles: Number((db.prepare('SELECT COUNT(*) AS n FROM profiles').get() as { n: number }).n),
  emails: Number((db.prepare('SELECT COUNT(*) AS n FROM emails').get() as { n: number }).n),
  founders: Number((db.prepare('SELECT COUNT(*) AS n FROM founders').get() as { n: number }).n),
  startups: Number((db.prepare('SELECT COUNT(*) AS n FROM startups').get() as { n: number }).n),
};

console.log(`Workspace reset${all ? ' (all profiles removed)' : ''}.`);
console.log(`  profiles  ${counts.profiles}`);
console.log(`  emails    ${counts.emails}`);
console.log(`  startups  ${counts.startups}`);
console.log(`  founders  ${counts.founders}`);
console.log('  outbox    cleared');
