import type { Fact, ProfileAnswers } from '../../shared/types';

export const DEMO_PROFILE_ID = 'demo-aarav';

const fact = (
  id: string,
  type: Fact['type'],
  label: string,
  detail: string,
  confidence: number,
): Fact => ({
  id,
  type,
  label,
  detail,
  source: 'demo',
  confidence,
});

export const DEMO_ANSWERS: ProfileAnswers = {
  superpower: 'Turning messy user research into a crisp product bet — then shipping it.',
  lookingFor: 'A founding product role where I can own 0→1 and stay close to users.',
  sectors: ['Fintech', 'Consumer AI', 'Consumer internet', 'SaaS', 'B2B commerce'],
  locations: ['Bengaluru', 'Remote'],
  stages: ['Seed', 'Series A', 'Series B', 'Growth'],
  tone: 'warm',
  dealbreaker: 'No pure services or staffing roles.',
};

export const DEMO_FACTS: Fact[] = [
  fact('demo-edu-iit-delhi', 'education', 'IIT Delhi', 'B.Tech, Computer Science · 2017–2021', 0.98),
  fact('demo-co-flipkart', 'company', 'Flipkart', 'Product Manager · 2021–2024', 0.96),
  fact('demo-co-bain', 'company', 'Bain & Company', 'Summer Associate · 2020', 0.9),
  fact('demo-skill-product', 'skill', 'Product strategy', 'Roadmaps, 0→1 discovery, pricing', 0.95),
  fact('demo-skill-sql', 'skill', 'SQL', 'Comfortable with self-serve analysis', 0.85),
  fact('demo-skill-figma', 'skill', 'Figma', 'Wireframes and prototypes', 0.8),
  fact('demo-skill-research', 'skill', 'User research', 'Interviewing and synthesis', 0.9),
  fact('demo-skill-analytics', 'skill', 'Analytics', 'Funnels, cohort analysis, A/B tests', 0.88),
  fact('demo-interest-fintech', 'interest', 'Fintech', 'Payments and consumer credit', 0.9),
  fact('demo-interest-ai', 'interest', 'Consumer AI', 'AI-native consumer products', 0.85),
  fact('demo-interest-devtools', 'interest', 'Developer tools', 'APIs and developer experience', 0.8),
  fact('demo-interest-b2b', 'interest', 'B2B commerce', 'SMB software and marketplaces', 0.8),
  fact('demo-location-bengaluru', 'location', 'Bengaluru', 'Open to remote', 0.95),
];

export const DEMO_PROFILE_INPUT = {
  id: DEMO_PROFILE_ID,
  name: 'Aarav Mehta',
  email: 'aarav.mehta@example.com',
  headline: 'Product manager · consumer marketplaces',
  location: 'Bengaluru',
  linkedin: 'https://www.linkedin.com/in/aarav-mehta-demo',
  website: '',
  answers: DEMO_ANSWERS,
  facts: DEMO_FACTS,
  isDemo: true,
};
