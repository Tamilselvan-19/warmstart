import { randomUUID } from 'node:crypto';
import path from 'node:path';
import mammoth from 'mammoth';
import { extractText, getDocumentProxy } from 'unpdf';
import type { Fact } from '../../shared/types';
import {
  COMPANY_ALIASES,
  SCHOOL_ALIASES,
  canonicalCompany,
  canonicalLocation,
  canonicalSchool,
  canonicalSector,
  canonicalSkill,
} from './canonical';
import { cleanText, titleCase } from './text';

export interface ParsedCv {
  facts: Fact[];
  meta: {
    name?: string;
    email?: string;
    linkedin?: string;
    github?: string;
    location?: string;
    pages?: number;
    characters: number;
    method: 'rules';
  };
}

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const LINKEDIN_RE = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_%.-]+\/?/i;
const GITHUB_RE = /(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_.-]+\/?/i;
const PHONE_RE = /(?:\+?\d{1,3}[\s-]?)?(?:\d[\s-]?){10}/;

const SECTION_HEADERS = new Set([
  'experience',
  'work experience',
  'professional experience',
  'employment',
  'education',
  'academics',
  'skills',
  'technical skills',
  'projects',
  'summary',
  'profile',
  'about',
  'interests',
  'achievements',
  'awards',
  'certifications',
  'contact',
  'links',
]);

const ROLE_WORDS =
  /(engineer|manager|analyst|intern|associate|founder|product|design|marketing|sales|operations|consultant|developer|architect|lead|head|director|officer|president|scientist|researcher)/i;

const ACTION_RE =
  /^(led|built|launched|shipped|drove|increased|reduced|improved|grew|scaled|owned|designed|created|managed|moved|cut)\b/i;

const CITY_WORDS = [
  'Bengaluru',
  'Bangalore',
  'Gurugram',
  'Gurgaon',
  'Mumbai',
  'Delhi',
  'New Delhi',
  'Noida',
  'Chennai',
  'Hyderabad',
  'Pune',
  'Kolkata',
  'Ahmedabad',
  'Jaipur',
  'Remote',
];

const SKILL_CATALOG: { display: string; aliases: string[] }[] = [
  { display: 'Product strategy', aliases: ['product strategy', 'product management', 'product manager', 'roadmap', 'product thinking'] },
  { display: 'User research', aliases: ['user research', 'ux research', 'customer interviews', 'user interviews'] },
  { display: 'SQL', aliases: ['sql'] },
  { display: 'Python', aliases: ['python'] },
  { display: 'JavaScript', aliases: ['javascript', 'js'] },
  { display: 'TypeScript', aliases: ['typescript', 'ts'] },
  { display: 'React', aliases: ['react', 'react.js', 'reactjs'] },
  { display: 'Node.js', aliases: ['node.js', 'nodejs', 'node'] },
  { display: 'Figma', aliases: ['figma'] },
  { display: 'Analytics', aliases: ['analytics', 'google analytics', 'mixpanel', 'amplitude'] },
  { display: 'A/B testing', aliases: ['a/b testing', 'ab testing', 'experimentation', 'split testing'] },
  { display: 'Machine learning', aliases: ['machine learning', 'ml', 'deep learning', 'llm', 'nlp'] },
  { display: 'Data science', aliases: ['data science', 'data scientist'] },
  { display: 'Growth marketing', aliases: ['growth marketing', 'performance marketing', 'growth'] },
  { display: 'Sales', aliases: ['sales', 'business development', 'bizdev'] },
  { display: 'Operations', aliases: ['operations', 'supply chain', 'logistics'] },
  { display: 'Design', aliases: ['design', 'ux', 'ui design', 'interaction design'] },
  { display: 'Excel', aliases: ['excel', 'spreadsheets'] },
  { display: 'Tableau', aliases: ['tableau', 'power bi'] },
  { display: 'Jira', aliases: ['jira', 'asana', 'notion'] },
  { display: 'AWS', aliases: ['aws', 'amazon web services', 'gcp', 'azure', 'cloud'] },
  { display: 'Docker', aliases: ['docker', 'kubernetes', 'k8s'] },
  { display: 'Go', aliases: ['golang', 'go lang'] },
  { display: 'Java', aliases: ['java'] },
  { display: 'Swift', aliases: ['swift', 'ios'] },
  { display: 'Kotlin', aliases: ['kotlin', 'android'] },
  { display: 'Financial modelling', aliases: ['financial modelling', 'financial modeling', 'valuation'] },
  { display: 'Copywriting', aliases: ['copywriting', 'content writing'] },
  { display: 'Public speaking', aliases: ['public speaking', 'presentation'] },
];

const INTEREST_CATALOG: { display: string; aliases: string[] }[] = [
  { display: 'Fintech', aliases: ['fintech', 'payments', 'lending', 'investing', 'banking'] },
  { display: 'AI', aliases: ['artificial intelligence', 'ai', 'machine learning', 'llm', 'foundation models'] },
  { display: 'SaaS', aliases: ['saas', 'b2b software', 'enterprise software', 'developer tools'] },
  { display: 'B2B commerce', aliases: ['b2b', 'b2b commerce', 'supply chain', 'procurement', 'manufacturing'] },
  { display: 'Consumer internet', aliases: ['consumer internet', 'consumer', 'e-commerce', 'ecommerce', 'marketplace', 'quick commerce'] },
  { display: 'Health', aliases: ['health', 'healthcare', 'fitness', 'wellness'] },
  { display: 'Climate', aliases: ['climate', 'sustainability', 'clean energy', 'electric vehicle', 'ev'] },
  { display: 'Mobility', aliases: ['mobility', 'transport', 'ride hailing'] },
  { display: 'Developer tools', aliases: ['developer tools', 'devtools', 'api', 'apis', 'developer experience', 'dx'] },
  { display: 'Design', aliases: ['design systems', 'product design', 'ux'] },
];

function boundaryRegex(phrase: string): RegExp {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
}

function contains(text: string, phrase: string): boolean {
  return boundaryRegex(phrase).test(text);
}

function makeFact(
  type: Fact['type'],
  label: string,
  detail: string,
  confidence: number,
): Fact {
  return {
    id: `cv-${randomUUID()}`,
    type,
    label,
    detail,
    source: 'cv',
    confidence,
  };
}

function cleanLine(value: string): string {
  return value
    .replace(/\s+/g, ' ')
    .replace(/^[-•*·]\s*/, '')
    .trim();
}

function isNoise(line: string): boolean {
  const normalized = line.toLowerCase().replace(/:$/, '').trim();
  if (!normalized) return true;
  if (SECTION_HEADERS.has(normalized)) return true;
  if (EMAIL_RE.test(line) || LINKEDIN_RE.test(line) || GITHUB_RE.test(line)) return true;
  if (/^\+?\d[\d\s-]{8,}/.test(line)) return true;
  if (/^(resume|curriculum vitae|cv)$/i.test(normalized)) return true;
  return false;
}

function looksLikeName(line: string): boolean {
  const words = line.trim().split(/\s+/);
  if (words.length < 2 || words.length > 5) return false;
  if (/\d|@|http|linkedin|github/i.test(line)) return false;
  if (words.some((word) => word.length > 24)) return false;
  return /^[A-Za-z][A-Za-z.'’-]*(\s+[A-Za-z][A-Za-z.'’-]*)+$/.test(line.trim());
}

function extractName(lines: string[], filename?: string): string | undefined {
  for (const line of lines.slice(0, 8)) {
    if (!isNoise(line) && looksLikeName(line)) {
      return line
        .split(/\s+/)
        .map((word) => (word.toUpperCase() === word ? titleCase(word) : word))
        .join(' ');
    }
  }
  if (filename) {
    const base = path.basename(filename, path.extname(filename)).replace(/[-_]+/g, ' ').trim();
    if (base.length > 2 && looksLikeName(base)) return titleCase(base);
  }
  return undefined;
}

function lineWindow(lines: string[], index: number): string {
  const current = cleanLine(lines[index] || '');
  const next = cleanLine(lines[index + 1] || '');
  if (!next) return current;
  if (ROLE_WORDS.test(next) || /\b(19|20)\d{2}\b/.test(next)) return `${current} · ${next}`;
  return current;
}

function extractFactsFromText(rawText: string, filename?: string): ParsedCv {
  const text = cleanText(rawText);
  const lines = text.split('\n').map(cleanLine).filter(Boolean);
  const facts: Fact[] = [];
  const seen = new Set<string>();

  const addFact = (fact: Fact) => {
    const key = `${fact.type}::${fact.label.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    facts.push(fact);
  };

  const email = text.match(EMAIL_RE)?.[0]?.toLowerCase();
  const linkedinRaw = text.match(LINKEDIN_RE)?.[0];
  const githubRaw = text.match(GITHUB_RE)?.[0];
  const linkedin = linkedinRaw
    ? `https://${linkedinRaw.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '')}`
    : undefined;
  const github = githubRaw
    ? `https://${githubRaw.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '')}`
    : undefined;
  const name = extractName(lines, filename);

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const window = lineWindow(lines, index);

    for (const school of SCHOOL_ALIASES) {
      if (contains(line, school.alias)) {
        addFact(
          makeFact('education', canonicalSchool(school.canonical), window, 0.92),
        );
        break;
      }
    }

    for (const company of COMPANY_ALIASES) {
      if (contains(line, company.alias)) {
        addFact(
          makeFact('company', canonicalCompany(company.canonical), window, 0.88),
        );
        break;
      }
    }

    const genericCompany = line.match(/^([A-Z][A-Za-z0-9&.'’() -]{2,48})\s+(?:—|–|\||-)\s+(.+)$/);
    if (genericCompany) {
      const candidate = genericCompany[1].trim();
      const detail = genericCompany[2].trim();
      if (
        !SECTION_HEADERS.has(candidate.toLowerCase()) &&
        (ROLE_WORDS.test(detail) || /\b(19|20)\d{2}\b/.test(detail))
      ) {
        addFact(makeFact('company', canonicalCompany(candidate), `${candidate} · ${detail}`, 0.72));
      }
    }

    for (const skill of SKILL_CATALOG) {
      if (skill.aliases.some((alias) => contains(line, alias))) {
        addFact(makeFact('skill', skill.display, 'Detected in your CV', 0.75));
      }
    }

    for (const interest of INTEREST_CATALOG) {
      if (interest.aliases.some((alias) => contains(line, alias))) {
        addFact(makeFact('interest', interest.display, 'Detected in your CV', 0.6));
      }
    }

    const trimmed = line.replace(/^[-•*·]\s*/, '').trim();
    if (
      trimmed.length >= 24 &&
      trimmed.length <= 190 &&
      ACTION_RE.test(trimmed) &&
      facts.filter((fact) => fact.type === 'achievement').length < 5
    ) {
      addFact(makeFact('achievement', trimmed, 'From your CV', 0.62));
    }
  }

  const locationLine = lines.slice(0, 12).join(' ');
  const location = CITY_WORDS.find((city) => contains(locationLine, city));
  if (location) {
    addFact(makeFact('location', canonicalLocation(location), 'Detected in your CV', 0.7));
  }

  if (email && !name) {
    const local = email.split('@')[0].replace(/[._-]+/g, ' ').trim();
    if (looksLikeName(local)) {
      addFact(makeFact('project', 'Contact email detected', email, 0.9));
    }
  }

  return {
    facts,
    meta: {
      name,
      email,
      linkedin,
      github,
      location: location ? canonicalLocation(location) : undefined,
      characters: text.length,
      method: 'rules',
    },
  };
}

export function extractFacts(text: string, filename?: string): ParsedCv {
  return extractFactsFromText(text, filename);
}

export async function parseCvBuffer(
  buffer: Buffer,
  mimetype: string,
  filename: string,
): Promise<ParsedCv> {
  const extension = path.extname(filename).toLowerCase();
  let text = '';

  if (mimetype === 'application/pdf' || extension === '.pdf') {
    try {
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      const result = await extractText(pdf, { mergePages: true });
      text = Array.isArray(result.text) ? result.text.join('\n\n') : result.text;
    } catch {
      throw new Error('Could not read this PDF. It may be scanned or password-protected — paste the text instead.');
    }
  } else if (
    mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    extension === '.docx'
  ) {
    const result = await mammoth.extractRawText({ buffer });
    text = result.value;
  } else if (mimetype.startsWith('text/') || ['.txt', '.md', '.markdown'].includes(extension)) {
    text = buffer.toString('utf8');
  } else {
    throw new Error('Unsupported file. Upload a PDF, DOCX, TXT or Markdown file.');
  }

  if (!text.trim()) {
    throw new Error('We could not find text in that file. If it is a scanned PDF, paste the text instead.');
  }

  return extractFactsFromText(text, filename);
}

export function toFactType(value: string): Fact['type'] | null {
  const allowed: Fact['type'][] = [
    'education',
    'company',
    'skill',
    'interest',
    'achievement',
    'location',
    'project',
  ];
  const normalized = value.trim().toLowerCase();
  const aliases: Record<string, Fact['type']> = {
    work: 'company',
    job: 'company',
    employer: 'company',
    school: 'education',
    university: 'education',
    degree: 'education',
    expertise: 'skill',
    interest: 'interest',
    award: 'achievement',
    city: 'location',
    sideproject: 'project',
    'side project': 'project',
  };
  return allowed.includes(normalized as Fact['type'])
    ? (normalized as Fact['type'])
    : aliases[normalized] ?? null;
}

export function canonicalFactLabel(type: Fact['type'], label: string): string {
  if (type === 'education') return canonicalSchool(label);
  if (type === 'company') return canonicalCompany(label);
  if (type === 'skill') return canonicalSkill(label);
  if (type === 'interest') return canonicalSector(label);
  if (type === 'location') return canonicalLocation(label);
  return label.trim();
}
