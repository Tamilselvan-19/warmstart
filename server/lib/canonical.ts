import { unique } from './text';

type AliasGroup = {
  canonical: string;
  aliases: string[];
};

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsPhrase(input: string, phrase: string): boolean {
  const normalized = normalize(phrase);
  if (!normalized) return false;
  return new RegExp(`(^| )${escapeRegex(normalized)}( |$)`).test(input);
}

function matchGroup(groups: AliasGroup[], value: string): string | null {
  const input = normalize(value);
  for (const group of groups) {
    if (group.aliases.some((alias) => containsPhrase(input, alias))) {
      return group.canonical;
    }
  }
  return null;
}

export const SCHOOL_GROUPS: AliasGroup[] = [
  { canonical: 'IIT Delhi', aliases: ['iit delhi', 'iitd', 'indian institute of technology delhi', 'indian institute of technology, delhi'] },
  { canonical: 'IIT Bombay', aliases: ['iit bombay', 'iitb', 'indian institute of technology bombay', 'indian institute of technology, bombay'] },
  { canonical: 'IIT Madras', aliases: ['iit madras', 'iitm', 'indian institute of technology madras', 'indian institute of technology, madras'] },
  { canonical: 'IIT Kanpur', aliases: ['iit kanpur', 'iitk', 'indian institute of technology kanpur', 'indian institute of technology, kanpur'] },
  { canonical: 'IIT Kharagpur', aliases: ['iit kharagpur', 'iitkgp', 'indian institute of technology kharagpur', 'indian institute of technology, kharagpur'] },
  { canonical: 'IIT Roorkee', aliases: ['iit roorkee', 'iitr', 'indian institute of technology roorkee', 'indian institute of technology, roorkee'] },
  { canonical: 'IIT Guwahati', aliases: ['iit guwahati', 'iitg', 'indian institute of technology guwahati', 'indian institute of technology, guwahati'] },
  { canonical: 'IIT Hyderabad', aliases: ['iit hyderabad', 'indian institute of technology hyderabad'] },
  { canonical: 'BITS Pilani', aliases: ['bits pilani', 'birla institute of technology and science', 'bits, pilani'] },
  { canonical: 'IIM Ahmedabad', aliases: ['iim ahmedabad', 'iima', 'indian institute of management ahmedabad'] },
  { canonical: 'IIM Calcutta', aliases: ['iim calcutta', 'iimc', 'indian institute of management calcutta'] },
  { canonical: 'IIM Bangalore', aliases: ['iim bangalore', 'iimb', 'indian institute of management bangalore'] },
  { canonical: 'Stanford University', aliases: ['stanford university', 'stanford'] },
  { canonical: 'McGill University', aliases: ['mcgill university', 'mcgill'] },
  { canonical: 'Princeton University', aliases: ['princeton university', 'princeton'] },
  { canonical: 'BIT Mesra', aliases: ['bit mesra', 'birla institute of technology mesra', 'birla institute of technology, mesra'] },
  { canonical: 'College of Engineering Guindy', aliases: ['college of engineering guindy', 'ceg chennai', 'college of engineering, guindy'] },
  { canonical: 'ISB', aliases: ['indian school of business', 'isb hyderabad', 'isb'] },
  { canonical: 'NIT Trichy', aliases: ['nit trichy', 'national institute of technology tiruchirappalli'] },
  { canonical: 'IIIT Hyderabad', aliases: ['iiit hyderabad', 'international institute of information technology hyderabad'] },
  { canonical: 'Delhi University', aliases: ['delhi university', 'university of delhi', 'du'] },
  { canonical: 'Mumbai University', aliases: ['mumbai university', 'university of mumbai'] },
  { canonical: 'VIT Vellore', aliases: ['vit vellore', 'vellore institute of technology'] },
  { canonical: 'Manipal Institute of Technology', aliases: ['manipal institute of technology', 'mit manipal'] },
];

export const SCHOOL_ALIASES = SCHOOL_GROUPS.flatMap((group) =>
  group.aliases.map((alias) => ({ alias, canonical: group.canonical })),
);

export function canonicalSchool(value: string): string {
  const match = matchGroup(SCHOOL_GROUPS, value);
  if (match) return match;
  return value.trim().replace(/\s+/g, ' ');
}

const COMPANY_GROUPS: AliasGroup[] = [
  { canonical: 'Flipkart', aliases: ['flipkart', 'flipkart internet'] },
  { canonical: 'Bain & Company', aliases: ['bain and company', 'bain & company', 'bain and co', 'bain'] },
  { canonical: 'McKinsey & Company', aliases: ['mckinsey', 'mckinsey and company'] },
  { canonical: 'Boston Consulting Group', aliases: ['boston consulting group', 'bcg'] },
  { canonical: 'Kotak Mahindra', aliases: ['kotak mahindra', 'kotak mahindra capital', 'kotak'] },
  { canonical: 'Microsoft', aliases: ['microsoft'] },
  { canonical: 'Google', aliases: ['google', 'alphabet'] },
  { canonical: 'Amazon', aliases: ['amazon', 'aws', 'amazon web services'] },
  { canonical: 'Meta', aliases: ['meta platforms', 'facebook', 'meta'] },
  { canonical: 'Zoho', aliases: ['zoho', 'zoho corporation'] },
  { canonical: 'Myntra', aliases: ['myntra'] },
  { canonical: 'Uber', aliases: ['uber'] },
  { canonical: 'Paytm', aliases: ['paytm', 'one97'] },
  { canonical: 'PhonePe', aliases: ['phonepe'] },
  { canonical: 'Swiggy', aliases: ['swiggy'] },
  { canonical: 'Zomato', aliases: ['zomato', 'eternal'] },
  { canonical: 'Meesho', aliases: ['meesho', 'fashnear'] },
  { canonical: 'Razorpay', aliases: ['razorpay'] },
  { canonical: 'Ola', aliases: ['ola', 'olacabs', 'ani technologies'] },
  { canonical: 'OYO', aliases: ['oyo', 'oyo rooms'] },
  { canonical: 'Unilever', aliases: ['unilever', 'hindustan unilever', 'hul'] },
  { canonical: 'Procter & Gamble', aliases: ['procter and gamble', 'p&g', 'p and g'] },
  { canonical: 'Accenture', aliases: ['accenture'] },
  { canonical: 'Infosys', aliases: ['infosys'] },
  { canonical: 'TCS', aliases: ['tata consultancy services', 'tcs'] },
  { canonical: 'Wipro', aliases: ['wipro'] },
  { canonical: 'Cognizant', aliases: ['cognizant'] },
  { canonical: 'Deloitte', aliases: ['deloitte'] },
  { canonical: 'EY', aliases: ['ernst and young', 'ernst & young', 'ey'] },
  { canonical: 'PwC', aliases: ['pricewaterhousecoopers', 'pwc'] },
  { canonical: 'KPMG', aliases: ['kpmg'] },
  { canonical: 'Goldman Sachs', aliases: ['goldman sachs'] },
  { canonical: 'JP Morgan', aliases: ['jp morgan', 'jpmorgan', 'j.p. morgan'] },
  { canonical: 'Morgan Stanley', aliases: ['morgan stanley'] },
  { canonical: 'Adobe', aliases: ['adobe'] },
  { canonical: 'Atlassian', aliases: ['atlassian'] },
  { canonical: 'Freshworks', aliases: ['freshworks'] },
  { canonical: 'Zetwerk', aliases: ['zetwerk'] },
  { canonical: 'Udaan', aliases: ['udaan'] },
  { canonical: 'Moglix', aliases: ['moglix'] },
  { canonical: 'Postman', aliases: ['postman'] },
  { canonical: 'BrowserStack', aliases: ['browserstack'] },
];

export const COMPANY_ALIASES = COMPANY_GROUPS.flatMap((group) =>
  group.aliases.map((alias) => ({ alias, canonical: group.canonical })),
);

export function canonicalCompany(value: string): string {
  const match = matchGroup(COMPANY_GROUPS, value);
  if (match) return match;
  return value
    .trim()
    .replace(/\b(pvt|private|limited|ltd|inc|incorporated|technologies|technology|internet|india)\b/gi, '')
    .replace(/\s+/g, ' ')
    .replace(/[,.]$/g, '')
    .trim();
}

const SKILL_FAMILIES: { canonical: string; aliases: string[] }[] = [
  { canonical: 'Product', aliases: ['product', 'pm', 'product management', 'product strategy', 'user research', 'ux research', 'roadmap'] },
  { canonical: 'Engineering', aliases: ['engineering', 'engineer', 'software', 'developer', 'full stack', 'fullstack', 'backend', 'frontend', 'mobile', 'android', 'ios', 'devops', 'sre'] },
  { canonical: 'Design', aliases: ['design', 'designer', 'figma', 'ux', 'ui', 'interaction design', 'visual design'] },
  { canonical: 'Data', aliases: ['data', 'analytics', 'sql', 'a/b testing', 'ab testing', 'experimentation', 'business intelligence', 'bi'] },
  { canonical: 'AI/ML', aliases: ['ai', 'ml', 'machine learning', 'deep learning', 'artificial intelligence', 'llm', 'nlp', 'computer vision', 'data science'] },
  { canonical: 'Growth', aliases: ['growth', 'growth marketing', 'performance marketing', 'acquisition', 'marketing'] },
  { canonical: 'Operations', aliases: ['operations', 'ops', 'supply chain', 'logistics', 'category management'] },
  { canonical: 'GTM', aliases: ['sales', 'business development', 'bizdev', 'gtm', 'go to market', 'partnerships', 'customer success'] },
  { canonical: 'Fintech', aliases: ['fintech', 'payments', 'finance', 'financial services', 'banking', 'lending', 'investing'] },
  { canonical: 'Brand', aliases: ['brand', 'brand marketing', 'content', 'communications'] },
  { canonical: 'Retail', aliases: ['retail', 'ecommerce', 'e-commerce', 'marketplace'] },
  { canonical: 'Hardware', aliases: ['hardware', 'manufacturing', 'mechanical', 'electrical', 'embedded'] },
  { canonical: 'Health', aliases: ['health', 'healthcare', 'fitness', 'wellness'] },
  { canonical: 'Climate', aliases: ['climate', 'energy', 'electric vehicle', 'ev', 'sustainability'] },
  { canonical: 'Mobility', aliases: ['mobility', 'transport', 'ride hailing', 'logistics'] },
  { canonical: 'Hospitality', aliases: ['hospitality', 'hotels', 'travel'] },
  { canonical: 'Enterprise', aliases: ['enterprise', 'b2b saas', 'mid market'] },
  { canonical: 'SaaS', aliases: ['saas', 'software as a service'] },
  { canonical: 'Developer tools', aliases: ['developer tools', 'devtools', 'api', 'apis', 'infrastructure', 'platform'] },
];

function familyFor(value: string, groups: { canonical: string; aliases: string[] }[]): string | null {
  const input = normalize(value);
  for (const group of groups) {
    if (group.aliases.some((alias) => containsPhrase(input, alias))) {
      return group.canonical;
    }
  }
  return null;
}

export function canonicalSkill(value: string): string {
  return familyFor(value, SKILL_FAMILIES) || value.trim().replace(/\s+/g, ' ');
}

export function skillFamilies(values: string[]): string[] {
  return unique(values.map(canonicalSkill).filter(Boolean));
}

const SECTOR_FAMILIES: { canonical: string; aliases: string[] }[] = [
  { canonical: 'Fintech', aliases: ['fintech', 'financial services', 'payments', 'banking', 'lending', 'investing', 'financial inclusion', 'insurance', 'wealth'] },
  { canonical: 'AI', aliases: ['ai', 'artificial intelligence', 'machine learning', 'foundation models', 'enterprise ai', 'decision science', 'research', 'llm', 'nlp'] },
  { canonical: 'SaaS', aliases: ['saas', 'enterprise software', 'developer tools', 'devtools', 'data infrastructure', 'api infrastructure', 'customer engagement', 'marketing technology', 'digital adoption', 'testing', 'smb software', 'public infrastructure', 'customer experience', 'procurement software'] },
  { canonical: 'B2B', aliases: ['b2b', 'b2b commerce', 'manufacturing', 'supply chain', 'logistics', 'industrial', 'procurement', 'warehousing'] },
  { canonical: 'Consumer', aliases: ['consumer', 'consumer internet', 'e-commerce', 'ecommerce', 'marketplace', 'quick commerce', 'social commerce', 'food', 'd2c', 'beauty', 'eyewear', 'home services', 'consumer services', 'social media', 'local languages', 'content', 'fashion', 'retail'] },
  { canonical: 'Health', aliases: ['health', 'healthcare', 'fitness', 'wellness', 'preventive health'] },
  { canonical: 'Climate', aliases: ['climate', 'energy', 'electric vehicles', 'ev', 'sustainability', 'clean energy'] },
  { canonical: 'Mobility', aliases: ['mobility', 'ride hailing', 'transport', 'automotive'] },
  { canonical: 'Hospitality', aliases: ['hospitality', 'hotels', 'travel', 'budget hotels'] },
];

export function canonicalSector(value: string): string {
  return familyFor(value, SECTOR_FAMILIES) || value.trim().replace(/\s+/g, ' ');
}

export function sectorFamilies(values: string[]): string[] {
  return unique(values.map(canonicalSector).filter(Boolean));
}

const LOCATION_ALIASES: Record<string, string> = {
  bangalore: 'Bengaluru',
  bengaluru: 'Bengaluru',
  gurgaon: 'Gurugram',
  gurugram: 'Gurugram',
  bombay: 'Mumbai',
  mumbai: 'Mumbai',
  'new delhi': 'Delhi',
  delhi: 'Delhi',
  noida: 'Noida',
  'greater noida': 'Noida',
  chennai: 'Chennai',
  madras: 'Chennai',
  hyderabad: 'Hyderabad',
  pune: 'Pune',
  kolkata: 'Kolkata',
  calcutta: 'Kolkata',
  ahmedabad: 'Ahmedabad',
  jaipur: 'Jaipur',
  remote: 'Remote',
  'work from home': 'Remote',
  wfh: 'Remote',
};

export function canonicalLocation(value: string): string {
  const normalized = normalize(value);
  if (!normalized) return '';
  for (const [alias, city] of Object.entries(LOCATION_ALIASES)) {
    if (normalized === alias || normalized.includes(alias)) return city;
  }
  return value.trim().replace(/\s+/g, ' ');
}

const METROS: Record<string, string[]> = {
  'Delhi NCR': ['Delhi', 'Gurugram', 'Noida', 'Faridabad', 'Ghaziabad'],
  'Mumbai Metropolitan Region': ['Mumbai', 'Navi Mumbai', 'Thane'],
};

export function isSameMetro(a: string, b: string): boolean {
  if (!a || !b) return false;
  return Object.values(METROS).some((cities) => cities.includes(a) && cities.includes(b));
}

export function locationFit(profileLocations: string[], founderLocation: string): {
  score: number;
  matched: string;
  label: string;
} {
  const founderCity = canonicalLocation(founderLocation);
  const profileCities = unique(profileLocations.map(canonicalLocation).filter(Boolean));
  if (!founderCity || profileCities.length === 0) {
    return { score: 0, matched: '', label: 'Not enough location data' };
  }
  if (profileCities.includes(founderCity)) {
    return {
      score: 1,
      matched: founderCity,
      label: founderCity === 'Remote' ? 'Both remote-friendly' : `Both in ${founderCity}`,
    };
  }
  const metro = profileCities.find((city) => isSameMetro(city, founderCity));
  if (metro) {
    const metroName = Object.entries(METROS).find(([, cities]) => cities.includes(metro) && cities.includes(founderCity))?.[0];
    return {
      score: 0.8,
      matched: metroName || founderCity,
      label: `Both in ${metroName || founderCity}`,
    };
  }
  if (profileCities.includes('Remote')) {
    return { score: 0.7, matched: 'Remote', label: 'Open to remote; they are in ' + founderCity };
  }
  return { score: 0.15, matched: founderCity, label: `They are in ${founderCity}` };
}

const STAGE_ORDER = ['Seed', 'Series A', 'Series B', 'Series C', 'Series D', 'Growth', 'Public', 'Bootstrapped'];

export function canonicalStage(value: string): string {
  const input = normalize(value);
  const found = STAGE_ORDER.find((stage) => normalize(stage) === input);
  if (found) return found;
  if (input.includes('seed')) return 'Seed';
  if (input.includes('series a')) return 'Series A';
  if (input.includes('series b')) return 'Series B';
  if (input.includes('series c')) return 'Series C';
  if (input.includes('series d')) return 'Series D';
  if (input.includes('growth') || input.includes('late')) return 'Growth';
  if (input.includes('public') || input.includes('listed')) return 'Public';
  if (input.includes('bootstrapped') || input.includes('profitable')) return 'Bootstrapped';
  return value.trim() || 'Growth';
}

export function stageFit(preferences: string[], startupStage: string): {
  score: number;
  matched: string;
  label: string;
} {
  const prefs = preferences.map(canonicalStage);
  const stage = canonicalStage(startupStage);
  if (prefs.length === 0 || prefs.includes('Any')) {
    return { score: 0.8, matched: stage, label: `${stage}-stage company` };
  }
  if (prefs.includes(stage)) {
    return { score: 1, matched: stage, label: `${stage}-stage, like you asked` };
  }
  const prefIndexes = prefs.map((pref) => STAGE_ORDER.indexOf(pref)).filter((index) => index >= 0);
  const stageIndex = STAGE_ORDER.indexOf(stage);
  const distance = prefIndexes.length ? Math.min(...prefIndexes.map((index) => Math.abs(index - stageIndex))) : 9;
  if (distance === 1) {
    return { score: 0.6, matched: stage, label: `${stage}-stage, adjacent to your preference` };
  }
  if ((prefs.includes('Growth') || prefs.includes('Public')) && (stage === 'Growth' || stage === 'Public' || stage === 'Bootstrapped')) {
    return { score: 0.8, matched: stage, label: `${stage}-stage, close to your preference` };
  }
  return { score: 0.25, matched: stage, label: `${stage}-stage, outside your stated preference` };
}
