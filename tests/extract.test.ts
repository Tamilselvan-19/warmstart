import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractFacts, parseCvBuffer, toFactType } from '../server/lib/extract';

const SAMPLE = fs.readFileSync(path.resolve(process.cwd(), 'data', 'sample-cv.txt'), 'utf8');

describe('CV extraction', () => {
  it('pulls contact details and facts from the sample CV', () => {
    const parsed = extractFacts(SAMPLE, 'sample-cv.txt');
    expect(parsed.meta.name).toMatch(/Aarav Mehta/i);
    expect(parsed.meta.email).toBe('aarav.mehta@example.com');
    expect(parsed.meta.linkedin).toContain('linkedin.com/in/aaravmehta');
    expect(parsed.facts.length).toBeGreaterThanOrEqual(12);
    expect(parsed.meta.method).toBe('rules');
  });

  it('finds education, company and skill facts', () => {
    const parsed = extractFacts(SAMPLE, 'sample-cv.txt');
    const types = new Set(parsed.facts.map((fact) => fact.type));
    expect(types.has('education')).toBe(true);
    expect(types.has('company')).toBe(true);
    expect(types.has('skill')).toBe(true);
    expect(parsed.facts.some((fact) => fact.label === 'IIT Delhi')).toBe(true);
    expect(parsed.facts.some((fact) => fact.label === 'Flipkart')).toBe(true);
  });

  it('reads a pasted CV with a different layout', () => {
    const text = [
      'PRIYA NAIR',
      'priya.nair@example.com | Bengaluru',
      '',
      'EXPERIENCE',
      'Razorpay - Senior Product Manager (2022-2025)',
      'Owned merchant onboarding and checkout conversion.',
      'Zoho - Product Analyst (2019-2022)',
      '',
      'EDUCATION',
      'BITS Pilani - B.E. Computer Science (2015-2019)',
      '',
      'SKILLS',
      'Product strategy, SQL, user research, analytics',
    ].join('\n');
    const parsed = extractFacts(text, 'pasted.txt');
    expect(parsed.meta.name).toMatch(/Priya Nair/i);
    expect(parsed.meta.email).toBe('priya.nair@example.com');
    expect(parsed.facts.some((fact) => fact.label === 'Razorpay')).toBe(true);
    expect(parsed.facts.some((fact) => fact.label === 'BITS Pilani')).toBe(true);
    expect(parsed.facts.some((fact) => fact.type === 'skill')).toBe(true);
  });

  it('does not invent contact details from a sparse text file', () => {
    const parsed = extractFacts('SOURAV DAS\nSome work on side projects.\n', 'sparse.txt');
    expect(parsed.meta.email).toBeUndefined();
    expect(parsed.facts.some((fact) => fact.type === 'education')).toBe(false);
  });

  it('parses a plain-text buffer through the file entry point', async () => {
    const parsed = await parseCvBuffer(Buffer.from(SAMPLE, 'utf8'), 'text/plain', 'sample-cv.txt');
    expect(parsed.meta.email).toBe('aarav.mehta@example.com');
    expect(parsed.facts.length).toBeGreaterThanOrEqual(12);
  });

  it('maps loose labels to canonical fact types', () => {
    expect(toFactType('education')).toBe('education');
    expect(toFactType('work')).toBe('company');
    expect(toFactType('school')).toBe('education');
    expect(toFactType('nonsense')).toBeNull();
  });
});
