import { describe, expect, it } from 'vitest';
import { generateEmail, previewFor, validateDraft } from '../server/lib/compose';
import { demoProfile, founderWithStartup, startup } from './helpers';

function draftFor(tone: 'warm' | 'direct' | 'curious' = 'warm', variant = 0) {
  return generateEmail(
    demoProfile(),
    founderWithStartup('udaan', 'sujeet-kumar'),
    startup('udaan'),
    tone,
    variant,
  );
}

describe('email composition', () => {
  it('produces a valid, evidence-grounded draft', () => {
    const { draft, preview } = draftFor();
    expect(validateDraft(draft.subject, draft.body)).toEqual([]);
    expect(draft.body).toContain('Hi Sujeet');
    expect(draft.body).toContain('Thanks,\nAarav Mehta');
    expect(draft.body).toContain('IIT Delhi');
    expect(draft.body).toContain('Flipkart');
    expect(draft.body).toContain('kirana digitisation');
    expect(draft.evidence.some((item) => item.type === 'founder_fact')).toBe(true);
    expect(draft.evidence.some((item) => item.type === 'profile_fact')).toBe(true);
    expect(draft.evidence.some((item) => item.type === 'startup_fact')).toBe(true);
    expect(preview.wordCount).toBeLessThanOrEqual(150);
    expect(preview.personalisation.sharedSchool).toBe(true);
    expect(preview.personalisation.sharedCompany).toBe(true);
    expect(preview.personalisation.sectorInterest).toBe(true);
    expect(preview.personalisation.specificHook).toBe(true);
    expect(preview.personalisation.clearAsk).toBe(true);
    expect(preview.personalisation.under150Words).toBe(true);
  });

  it('changes subject and cadence by tone without breaking the draft', () => {
    const warm = draftFor('warm');
    const direct = draftFor('direct');
    const curious = draftFor('curious');
    expect(direct.draft.subject).not.toBe(warm.draft.subject);
    expect(curious.draft.subject).not.toBe(warm.draft.subject);
    expect(validateDraft(direct.draft.subject, direct.draft.body)).toEqual([]);
    expect(validateDraft(curious.draft.subject, curious.draft.body)).toEqual([]);
    expect(direct.preview.wordCount).toBeLessThan(warm.preview.wordCount);
  });

  it('varies the company hook by variant', () => {
    const first = draftFor('warm', 0);
    const second = draftFor('warm', 1);
    expect(first.draft.body).not.toBe(second.draft.body);
    expect(validateDraft(second.draft.subject, second.draft.body)).toEqual([]);
  });

  it('never emits an unresolved placeholder or undefined value', () => {
    for (const tone of ['warm', 'direct', 'curious'] as const) {
      for (const variant of [0, 1, 2]) {
        const { draft } = draftFor(tone, variant);
        expect(draft.body).not.toMatch(/\{\{|\}\}|\bundefined\b|\bNaN\b/);
        expect(draft.subject).not.toMatch(/\{\{|\}\}|\bundefined\b|\bNaN\b/);
      }
    }
  });

  it('flags bad drafts for the API guard', () => {
    expect(validateDraft('', 'A long enough body that still fails because the subject is empty.')).toContain('Subject is empty.');
    expect(validateDraft('Hi', 'short')).toContain('Body is too short to be a real email.');
    expect(validateDraft('{{name}} intro', 'A body long enough to pass the minimum length but with a placeholder.')).toContain(
      'There is an unresolved placeholder in the draft.',
    );
    expect(validateDraft('Hello', 'This body mentions undefined as a value, which should never happen.')).toContain(
      'The draft contains an empty value.',
    );
    expect(validateDraft('Line\nbreak', 'A body long enough to pass the minimum length but the subject has a newline.')).toContain(
      'Subject cannot contain line breaks.',
    );
  });

  it('counts words and reading time from the actual body', () => {
    const body = 'Hi there,\n\nThis is a short note with ten words or so.\n\nThanks,\nAarav';
    const preview = previewFor(demoProfile(), founderWithStartup('udaan', 'sujeet-kumar'), body);
    expect(preview.wordCount).toBe(body.trim().split(/\s+/).length);
    expect(preview.readingSeconds).toBeGreaterThanOrEqual(15);
  });
});
