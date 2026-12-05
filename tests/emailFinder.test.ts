import { describe, expect, it } from 'vitest';
import { generateEmailCandidates } from '../server/lib/emailFinder';

describe('email route generation', () => {
  it('generates labelled patterns for a two-part name', () => {
    const candidates = generateEmailCandidates('Sujeet Kumar', 'udaan.com');
    expect(candidates).toHaveLength(7);
    expect(candidates[0]).toMatchObject({
      email: 'sujeet.kumar@udaan.com',
      pattern: 'first.last',
      syntaxValid: true,
      status: 'candidate',
    });
    expect(candidates.map((candidate) => candidate.pattern)).toEqual([
      'first.last',
      'first',
      'firstlast',
      'f.last',
      'first_last',
      'first.l',
      'last.first',
    ]);
    expect(candidates.every((candidate) => candidate.email.endsWith('@udaan.com'))).toBe(true);
    expect(candidates.every((candidate) => candidate.syntaxValid)).toBe(true);
  });

  it('uses the final surname for three-part names', () => {
    const candidates = generateEmailCandidates('Vivek Raghavan Iyer', 'example.com');
    expect(candidates[0].email).toBe('vivek.iyer@example.com');
    expect(candidates.some((candidate) => candidate.pattern === 'first')).toBe(true);
  });

  it('strips punctuation and accents from names', () => {
    const candidates = generateEmailCandidates("Ana María O'Neill", 'acme.io');
    expect(candidates[0].email).toBe('ana.oneill@acme.io');
  });

  it('keeps a single name as one conservative first-name pattern', () => {
    const candidates = generateEmailCandidates('Sujeet', 'udaan.com');
    expect(candidates).toHaveLength(1);
    expect(candidates[0]).toMatchObject({ email: 'sujeet@udaan.com', pattern: 'first' });
    expect(generateEmailCandidates('', 'udaan.com')).toEqual([]);
  });

  it('scores confidence in a stable descending order', () => {
    const candidates = generateEmailCandidates('Sujeet Kumar', 'udaan.com');
    for (let index = 1; index < candidates.length; index += 1) {
      expect(candidates[index - 1].confidence).toBeGreaterThan(candidates[index].confidence);
    }
    expect(Math.max(...candidates.map((candidate) => candidate.confidence))).toBeLessThan(100);
  });
});
