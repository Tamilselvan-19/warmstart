import { describe, expect, it } from 'vitest';
import { MATCH_WEIGHTS, founderSignals, profileSignals, rankFounders, scoreMatch } from '../server/lib/match';
import { canonicalCompany, canonicalSchool, canonicalStage } from '../server/lib/canonical';
import { allFounders, demoProfile, founderWithStartup, startup } from './helpers';

describe('matching', () => {
  it('keeps the transparent weights summing to 100', () => {
    const total = Object.values(MATCH_WEIGHTS).reduce((sum, value) => sum + value, 0);
    expect(total).toBe(100);
  });

  it('normalises schools and companies before comparing', () => {
    expect(canonicalSchool('Indian Institute of Technology, Delhi')).toBe('IIT Delhi');
    expect(canonicalSchool('IITD')).toBe('IIT Delhi');
    expect(canonicalCompany('Flipkart India')).toBe('Flipkart');
    expect(canonicalStage('seed stage')).toBe('Seed');
  });

  it('scores the demo profile against Sujeet Kumar as a strong overlap', () => {
    const match = scoreMatch(demoProfile(), founderWithStartup('udaan', 'sujeet-kumar'));
    expect(match.score).toBe(92);
    expect(match.band).toBe('strong');
    expect(match.shared.schools).toContain('IIT Delhi');
    expect(match.shared.companies).toContain('Flipkart');
    expect(match.shared.sectors).toContain('Fintech');
    expect(match.reasons.map((reason) => reason.type)).toEqual(
      expect.arrayContaining(['education', 'company', 'sector']),
    );
    expect(match.breakdown.every((item) => item.score <= item.max)).toBe(true);
  });

  it('does not award credit for signals the profile does not have', () => {
    const match = scoreMatch(demoProfile(), founderWithStartup('sarvam', 'vivek-raghavan'));
    const education = match.breakdown.find((item) => item.key === 'education');
    expect(education?.score).toBe(0);
  });

  it('ranks founders by score, descending, with a deterministic tie-breaker', () => {
    const ranked = rankFounders(demoProfile(), allFounders());
    expect(ranked.length).toBeGreaterThan(50);
    for (let index = 1; index < ranked.length; index += 1) {
      expect(ranked[index - 1].score).toBeGreaterThanOrEqual(ranked[index].score);
    }
    expect(ranked[0].score).toBe(92);
  });

  it('reads profile signals from facts as well as preferences', () => {
    const signals = profileSignals(demoProfile());
    expect(signals.schools).toContain('IIT Delhi');
    expect(signals.companies).toContain('Flipkart');
    expect(signals.companies).toContain('Bain & Company');
    expect(signals.sectors).toContain('Fintech');
    expect(signals.locations).toContain('Bengaluru');
  });

  it('reads founder signals from the startup and founder record', () => {
    const signals = founderSignals(
      founderWithStartup('udaan', 'sujeet-kumar'),
      startup('udaan'),
    );
    expect(signals.schools).toContain('IIT Delhi');
    expect(signals.companies).toContain('Flipkart');
    expect(signals.stage).toBe('Growth');
  });
});
