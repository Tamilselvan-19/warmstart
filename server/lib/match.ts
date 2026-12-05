import type {
  Founder,
  FounderWithStartup,
  MatchBreakdownItem,
  MatchReason,
  MatchResult,
  Profile,
  StartupSummary,
} from '../../shared/types';
import {
  canonicalCompany,
  canonicalLocation,
  canonicalSchool,
  canonicalSector,
  canonicalSkill,
  canonicalStage,
  locationFit,
  sectorFamilies,
  skillFamilies,
  stageFit,
} from './canonical';
import { clamp, unique } from './text';

export const MATCH_WEIGHTS = {
  education: 25,
  company: 23,
  skills: 17,
  sector: 20,
  location: 8,
  stage: 7,
} as const;

type Dimension = keyof typeof MATCH_WEIGHTS;

export interface ProfileSignals {
  schools: string[];
  companies: string[];
  skills: string[];
  sectors: string[];
  locations: string[];
  stages: string[];
}

export interface FounderSignals {
  schools: string[];
  companies: string[];
  skills: string[];
  sectors: string[];
  location: string;
  stage: string;
}

export function profileSignals(profile: Profile): ProfileSignals {
  const facts = profile.facts || [];
  const schools = unique(
    facts
      .filter((fact) => fact.type === 'education')
      .map((fact) => canonicalSchool(fact.label || fact.detail || ''))
      .filter(Boolean),
  );
  const companies = unique(
    facts
      .filter((fact) => fact.type === 'company')
      .map((fact) => canonicalCompany(fact.label || fact.detail || ''))
      .filter(Boolean),
  );
  const skills = unique([
    ...skillFamilies(facts.filter((fact) => fact.type === 'skill').map((fact) => fact.label)),
    ...skillFamilies([profile.headline || '']).filter((value) => value !== profile.headline),
  ]);
  const sectors = unique([
    ...sectorFamilies(profile.answers?.sectors || []),
    ...sectorFamilies(facts.filter((fact) => fact.type === 'interest').map((fact) => fact.label)),
  ]);
  const locations = unique([
    canonicalLocation(profile.location || ''),
    ...(profile.answers?.locations || []).map(canonicalLocation),
    ...facts.filter((fact) => fact.type === 'location').map((fact) => canonicalLocation(fact.label)),
  ].filter(Boolean));
  const stages = unique((profile.answers?.stages || []).map(canonicalStage).filter(Boolean));
  return { schools, companies, skills, sectors, locations, stages };
}

export function founderSignals(founder: Founder, startup: StartupSummary): FounderSignals {
  const schools = unique(founder.education.map(canonicalSchool).filter(Boolean));
  const companies = unique(founder.pastCompanies.map(canonicalCompany).filter(Boolean));
  const skills = unique(skillFamilies(founder.skills).filter(Boolean));
  const sectors = unique(
    sectorFamilies([
      startup.sector,
      startup.subsector,
      ...founder.interests,
    ]).filter(Boolean),
  );
  return {
    schools,
    companies,
    skills,
    sectors,
    location: canonicalLocation(founder.location || startup.location),
    stage: canonicalStage(startup.stage),
  };
}

function intersection(left: string[], right: string[]): string[] {
  const rightSet = new Set(right);
  return unique(left.filter((value) => rightSet.has(value)));
}

function reasonEvidence(kind: 'profile' | 'founder', type: string, value: string, founderId?: string): string {
  return kind === 'profile'
    ? `profile:${type}:${value}`
    : `founder:${founderId || ''}:${type}:${value}`;
}

export function scoreMatch(
  profile: Profile,
  founder: FounderWithStartup,
): MatchResult {
  const profileValues = profileSignals(profile);
  const founderValues = founderSignals(founder, founder.startup);

  const sharedSchools = intersection(profileValues.schools, founderValues.schools);
  const sharedCompanies = intersection(profileValues.companies, founderValues.companies);
  const sharedSkills = intersection(profileValues.skills, founderValues.skills);
  const sharedSectors = intersection(profileValues.sectors, founderValues.sectors);

  const educationScore = sharedSchools.length > 0 ? 1 : 0;
  const companyScore = sharedCompanies.length > 0 ? 1 : 0;
  const skillsScore = clamp(sharedSkills.length / 2, 0, 1);
  const sectorScore = clamp(sharedSectors.length / 2, 0, 1);
  const location = locationFit(profileValues.locations, founderValues.location);
  const stage = stageFit(profileValues.stages, founderValues.stage);

  const breakdown: MatchBreakdownItem[] = [
    {
      key: 'education',
      label: 'Shared education',
      score: educationScore * MATCH_WEIGHTS.education,
      max: MATCH_WEIGHTS.education,
      matched: sharedSchools,
      detail: sharedSchools.length
        ? `You both studied at ${sharedSchools.join(', ')}.`
        : 'No shared school in the public profile.',
    },
    {
      key: 'company',
      label: 'Shared company',
      score: companyScore * MATCH_WEIGHTS.company,
      max: MATCH_WEIGHTS.company,
      matched: sharedCompanies,
      detail: sharedCompanies.length
        ? `You both spent time at ${sharedCompanies.join(', ')}.`
        : 'No shared past company in the public profile.',
    },
    {
      key: 'skills',
      label: 'Shared craft',
      score: skillsScore * MATCH_WEIGHTS.skills,
      max: MATCH_WEIGHTS.skills,
      matched: sharedSkills,
      detail: sharedSkills.length
        ? `Shared focus: ${sharedSkills.join(', ')}.`
        : 'No overlapping skill tags.',
    },
    {
      key: 'sector',
      label: 'Sector fit',
      score: sectorScore * MATCH_WEIGHTS.sector,
      max: MATCH_WEIGHTS.sector,
      matched: sharedSectors,
      detail: sharedSectors.length
        ? `Shared sector interest: ${sharedSectors.join(', ')}.`
        : 'Sector is outside your stated interests.',
    },
    {
      key: 'location',
      label: 'Location',
      score: location.score * MATCH_WEIGHTS.location,
      max: MATCH_WEIGHTS.location,
      matched: location.matched ? [location.matched] : [],
      detail: location.label,
    },
    {
      key: 'stage',
      label: 'Stage fit',
      score: stage.score * MATCH_WEIGHTS.stage,
      max: MATCH_WEIGHTS.stage,
      matched: stage.matched ? [stage.matched] : [],
      detail: stage.label,
    },
  ];

  const score = Math.round(
    breakdown.reduce((total, item) => total + item.score, 0),
  );
  const band: MatchResult['band'] = score >= 78 ? 'strong' : score >= 62 ? 'good' : score >= 45 ? 'fair' : 'low';

  const reasons: MatchReason[] = [];
  if (sharedSchools.length) {
    reasons.push({
      type: 'education',
      label: `Both ${sharedSchools[0]}`,
      detail: `You studied at ${sharedSchools[0]}; ${founder.name} did too.`,
      evidence: [
        reasonEvidence('profile', 'school', sharedSchools[0]),
        reasonEvidence('founder', 'school', sharedSchools[0], founder.id),
      ],
    });
  }
  if (sharedCompanies.length) {
    reasons.push({
      type: 'company',
      label: `Both ex-${sharedCompanies[0]}`,
      detail: `You and ${founder.name} both spent time at ${sharedCompanies[0]}.`,
      evidence: [
        reasonEvidence('profile', 'company', sharedCompanies[0]),
        reasonEvidence('founder', 'company', sharedCompanies[0], founder.id),
      ],
    });
  }
  if (sharedSectors.length) {
    reasons.push({
      type: 'sector',
      label: `${sharedSectors.slice(0, 2).join(' + ')} ${sharedSectors.length === 1 ? 'is' : 'are'} on your list`,
      detail: `You said you are interested in ${sharedSectors.join(', ')}; ${founder.startup.name} works in ${founder.startup.sector}.`,
      evidence: sharedSectors.map((sector) => reasonEvidence('profile', 'sector', sector)),
    });
  }
  if (sharedSkills.length) {
    reasons.push({
      type: 'skills',
      label: `${sharedSkills.slice(0, 2).join(' + ')} is shared ground`,
      detail: `Your profile and ${founder.name}'s public focus overlap on ${sharedSkills.join(', ')}.`,
      evidence: sharedSkills.map((skill) => reasonEvidence('profile', 'skill', skill)),
    });
  }
  if (location.score >= 0.7) {
    reasons.push({
      type: 'location',
      label: location.label,
      detail: location.label,
      evidence: [],
    });
  }
  if (stage.score >= 0.8) {
    reasons.push({
      type: 'stage',
      label: stage.label,
      detail: stage.label,
      evidence: [],
    });
  }

  if (reasons.length === 0) {
    reasons.push({
      type: 'none',
      label: 'No obvious overlap yet',
      detail: 'There is no shared school, company or sector signal. If you reach out, lead with genuine curiosity and a specific question.',
      evidence: [],
    });
  }

  return {
    founderId: founder.id,
    score,
    band,
    reasons: reasons.slice(0, 4),
    breakdown,
    shared: {
      schools: sharedSchools,
      companies: sharedCompanies,
      skills: sharedSkills,
      sectors: sharedSectors,
      location: location.matched || undefined,
      stage: stage.matched || undefined,
    },
  };
}

export function rankFounders(profile: Profile, founders: FounderWithStartup[]): MatchResult[] {
  return founders
    .map((founder) => scoreMatch(profile, founder))
    .sort((a, b) => b.score - a.score || a.founderId.localeCompare(b.founderId));
}

export function dimensionLabel(dimension: Dimension): string {
  return {
    education: 'Education',
    company: 'Companies',
    skills: 'Craft',
    sector: 'Sector',
    location: 'Location',
    stage: 'Stage',
  }[dimension];
}
