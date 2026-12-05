import fs from 'node:fs';
import path from 'node:path';
import type {
  Founder,
  FounderWithStartup,
  Profile,
  SourceRef,
  Startup,
  StartupSummary,
} from '../shared/types';
import { DEMO_PROFILE_INPUT } from '../server/lib/demo';

interface Dataset {
  startups: (Startup & { founders: Founder[] })[];
}

let cache: Dataset | null = null;

function dataset(): Dataset {
  if (!cache) {
    const file = path.resolve(process.cwd(), 'data', 'startups.json');
    cache = JSON.parse(fs.readFileSync(file, 'utf8')) as Dataset;
  }
  return cache;
}

export function demoProfile(): Profile {
  const now = '2026-12-05T00:00:00.000Z';
  return {
    ...DEMO_PROFILE_INPUT,
    createdAt: now,
    updatedAt: now,
  } as Profile;
}

export function founderWithStartup(startupId: string, founderId: string): FounderWithStartup {
  const startup = dataset().startups.find((item) => item.id === startupId);
  if (!startup) throw new Error(`Unknown startup: ${startupId}`);
  const founder = startup.founders.find((item) => item.id === founderId);
  if (!founder) throw new Error(`Unknown founder: ${founderId}`);
  const { founders: _founders, ...summary } = startup;
  const sources: SourceRef[] = founder.sources?.length ? founder.sources : startup.sources;
  return {
    ...founder,
    startupId: startup.id,
    sources,
    startup: summary as StartupSummary,
  };
}

export function allFounders(): FounderWithStartup[] {
  return dataset().startups.flatMap((startup) => {
    const { founders: list, ...summary } = startup;
    return list.map((founder) => ({
      ...founder,
      startupId: startup.id,
      sources: founder.sources?.length ? founder.sources : startup.sources,
      startup: summary as StartupSummary,
    }));
  });
}

export function startup(startupId: string): StartupSummary {
  const found = dataset().startups.find((item) => item.id === startupId);
  if (!found) throw new Error(`Unknown startup: ${startupId}`);
  const { founders: _founders, ...summary } = found;
  return summary as StartupSummary;
}
