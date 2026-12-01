import type { Category, EducationLevel, Gender, Lang, Stream, UserProfile } from '../types';

export interface ExtractedField {
  key: keyof UserProfile;
  label: string;
  display: string;
}

export interface ExtractionResult {
  profile: UserProfile;
  fields: ExtractedField[];
  followUp?: string;
}

export const CRITICAL_FIELDS: Array<keyof UserProfile> = [
  'annualIncome',
  'category',
  'educationLevel',
];

const LABELS: Partial<Record<keyof UserProfile, string>> = {
  annualIncome: 'Annual income',
  category: 'Category',
  educationLevel: 'Education',
  course: 'Course',
  stream: 'Stream',
  gender: 'Gender',
  age: 'Age',
  rural: 'Rural',
  farmerChild: 'Farmer family',
  labourFamily: 'Labour family',
  hosteller: 'Hosteller',
  minority: 'Minority',
  pwd: 'PwD',
  state: 'State',
};

const has = (text: string, pattern: RegExp) => pattern.test(text);

/** Convert "1.2L", "1,20,000", "80k", "1.5 ಲಕ್ಷ" into exact rupees. */
function amountValue(raw: string, unit?: string): number | undefined {
  const cleaned = raw.replace(/,/g, '');
  const value = Number.parseFloat(cleaned);
  if (!Number.isFinite(value)) return undefined;

  const u = (unit ?? '').toLowerCase().trim();
  if (/^(crore|crores|cr)$/.test(u)) return Math.round(value * 1_00_00_000);
  if (/^(lakh|lakhs|lac|lk|l|ಲಕ್ಷ|ಲಕ್ಷಗಳು)$/.test(u) || u.includes('ಲಕ್ಷ')) {
    return Math.round(value * 1_00_000);
  }
  if (/^(k|thousand|thousands| ಸಾವಿರ|ಸಾವಿರ)$/.test(u) || u.includes('ಸಾವಿರ')) {
    return Math.round(value * 1_000);
  }
  return Math.round(value);
}

function extractIncome(text: string): number | undefined {
  const pattern = /(₹\s*)?(\d[\d,]*(?:\.\d+)?)\s*(crore|crores|cr|lakh|lakhs|lac|lk|k|thousand|ಸಾವಿರ|ಲಕ್ಷ|ಲಕ್ಷಗಳು)?/gi;
  let match: RegExpExecArray | null;
  let best: number | undefined;

  while ((match = pattern.exec(text)) !== null) {
    const value = amountValue(match[2], match[3]);
    if (value === undefined) continue;
    const context = text.slice(Math.max(0, match.index - 45), match.index + match[0].length + 20);
    const signalsIncome =
      has(context, /income|salary|annual|family|rupees|₹|ಆದಾಯ|ವಾರ್ಷಿಕ/i) || value >= 1000;
    if (signalsIncome && (best === undefined || value > best)) best = value;
  }
  return best;
}

function extractCategory(text: string): Category | undefined {
  const obcMatch = text.match(/\b(?:obc|o\.b\.c\.?|other backward)\s*(?:cat(?:egory)?\s*[-:]?\s*)?(1|2\s*[ab]|3\s*[ab])\b/i);
  if (obcMatch) {
    const raw = obcMatch[1].replace(/\s/g, '').toLowerCase();
    if (raw === '1') return 'OBC-1';
    if (raw === '2a') return 'OBC-2A';
    if (raw === '2b') return 'OBC-2B';
    if (raw === '3a') return 'OBC-3A';
    if (raw === '3b') return 'OBC-3B';
  }
  if (/ಎಸ್.?ಸಿ/.test(text) || /\b(?:sc|s\.c\.|scheduled caste)\b/i.test(text)) return 'SC';
  if (/ಎಸ್.?ಟಿ/.test(text) || /\b(?:st|s\.t\.|scheduled tribe)\b/i.test(text)) return 'ST';
  if (/\b(?:general|open category|ಜನರಲ್)\b/i.test(text)) return 'General';
  return undefined;
}

function extractEducation(text: string): EducationLevel | undefined {
  if (/ಪಿಎಚ್|ಡಾಕ್ಟರ/.test(text) || has(text, / PhD |ph\.?d|doctorate/i)) return 'phd';
  if (/ಸ್ನಾತಕೋತ್ತರ/.test(text) || has(text, /\b(?:pg|p\.g\.|m\.?tech|mba|m\.?sc|m\.?com|master|postgraduate)\b/i)) return 'pg';
  if (/ಪದವಿ/.test(text) || has(text, /\b(?:ug|u\.g\.|b\.?e\.?|be\b|b\.?tech|b\.?sc|b\.?com|bachelor|undergraduate)\b/i)) return 'ug';
  if (/ಡಿಪ್ಲೊಮಾ/.test(text) || has(text, /\bdiploma\b/i)) return 'diploma';
  if (has(text, /\b(?:school|class\s*\d{1,2}|10th|12th|sslc|puc|ಶಾಲೆ|ತರಗತಿ)\b/i)) return 'school';
  return undefined;
}

function extractStream(text: string): Stream | undefined {
  if (has(text, /engineer|b\.?e\.?\b|b\.?tech|ಎಂಜಿನಿಯರಿಂಗ್/i)) return 'engineering';
  if (has(text, /\b(?:science|b\.?sc)\b|ವಿಜ್ಞಾನ/i)) return 'science';
  if (has(text, /\b(?:commerce|b\.?com|bcom)\b|ವಾಣಿಜ್ಯ/i)) return 'commerce';
  if (has(text, /\b(?:arts|b\.?a\.?)\b|ಕಲೆ/i)) return 'arts';
  return undefined;
}

function extractCourse(text: string): string | undefined {
  const match = text.match(
    /\b(?:b\.?e\.?|b\.?tech|b\.?sc|b\.?com|b\.?a|diploma(?:\s+in\s+[\w\s]{2,24})?|m\.?tech|mba|ba\b|bcom)\b/i,
  );
  return match ? match[0].replace(/\s+/g, ' ').trim() : undefined;
}

function extractGender(text: string): Gender | undefined {
  if (has(text, /\b(?:girl|woman|female|she|her|lady|ಹುಡುಗಿ|ಮಹಿಳೆ|ಹೆಣ್ಣು)\b/i)) return 'female';
  if (has(text, /\b(?:boy|man|male|he|him|his|ಹುಡುಗ|ಪುರುಷ|ಗಂಡ)\b/i)) return 'male';
  return undefined;
}

function followUpFor(profile: UserProfile, lang: Lang): string | undefined {
  if (profile.annualIncome === undefined) {
    return lang === 'kn'
      ? 'ಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ಕುಟುಂಬದ ವಾರ್ಷಿಕ ಆದಾಯ ಎಷ್ಟು? (ಉದಾ: 1.2 ಲಕ್ಷ)'
      : 'Thanks! What is your family’s annual income? (e.g. 1.2 lakh)';
  }
  if (profile.category === undefined) {
    return lang === 'kn'
      ? 'ಆದಾಯ ಗೊತ್ತಾಯಿತು. ನಿಮ್ಮ ವರ್ಗ ಯಾವುದು — SC, ST, OBC 2A ಅಥವಾ General?'
      : 'Got it. Which category are you — SC, ST, OBC 2A, or General?';
  }
  if (profile.educationLevel === undefined) {
    return lang === 'kn'
      ? 'ಕೊನೆಯದಾಗಿ: ನೀವು ಯಾವ ಹಂತದಲ್ಲಿ ಓದುತ್ತಿದ್ದೀರಿ — ಡಿಪ್ಲೊಮಾ, ಪದವಿ ಅಥವಾ ಸ್ನಾತಕೋತ್ತರ?'
      : 'One last thing: what are you studying — diploma, undergraduate, or postgraduate?';
  }
  return undefined;
}

/**
 * Bilingual English / Kannada / Kanglish entity extraction.
 * This is language understanding ONLY. It never decides eligibility.
 */
export function extractProfile(text: string, lang: Lang = 'en'): ExtractionResult {
  const profile: UserProfile = {};
  const fields: ExtractedField[] = [];

  const aliases: Partial<Record<keyof UserProfile, keyof UserProfile>> = {
    annualIncome: 'annual_income',
    category: 'category_code',
    educationLevel: 'education_level',
    stream: 'course_stream',
    state: 'domicile_state',
    farmerChild: 'is_farmer_child',
    hosteller: 'is_hosteller',
    pwd: 'is_pwd',
    minority: 'is_minority',
    rural: 'is_rural',
  };

  const add = <K extends keyof UserProfile>(key: K, value: UserProfile[K], display: string) => {
    if (value === undefined) return;
    (profile as Record<keyof UserProfile, unknown>)[key] = value;
    const alias = aliases[key];
    if (alias) (profile as Record<keyof UserProfile, unknown>)[alias] = value;
    fields.push({ key, label: LABELS[key] ?? key, display });
  };

  const income = extractIncome(text);
  if (income !== undefined) add('annualIncome', income, `₹${income.toLocaleString('en-IN')}`);

  const category = extractCategory(text);
  if (category) add('category', category, category);

  const education = extractEducation(text);
  if (education) add('educationLevel', education, education.toUpperCase());

  const stream = extractStream(text);
  if (stream) add('stream', stream, stream);

  const course = extractCourse(text);
  if (course) add('course', course, course);

  const gender = extractGender(text);
  if (gender) add('gender', gender, gender);

  const ageMatch = text.match(/\b(\d{1,2})\s*(?:years old|yrs old|year old|ವರ್ಷ)\b/i);
  if (ageMatch) add('age', Number(ageMatch[1]), `${ageMatch[1]} years`);

  const booleanFlags: Array<[keyof UserProfile, RegExp, string]> = [
    ['rural', /rural|village|ಗ್ರಾಮೀಣ|ಹಳ್ಳಿ/i, 'Rural'],
    ['farmerChild', /farmer|raitha|agricultur|ಕೃಷಿಕ|ರೈತ/i, 'Farmer family'],
    ['labourFamily', /labour|labor|coolie|ಕಾರ್ಮಿಕ/i, 'Labour family'],
    ['hosteller', /hostel|residenti|ಹಾಸ್ಟೆಲ್|ವಸತಿ/i, 'Hosteller'],
    ['minority', /minority|muslim|christian|ಅಲ್ಪಸಂಖ್ಯಾತ/i, 'Minority'],
    ['pwd', /pwd|disab|divyang|handicap|ಅಂಗವಿಕಲ/i, 'PwD'],
  ];
  for (const [key, pattern, display] of booleanFlags) {
    if (has(text, pattern)) add(key, true as never, display);
  }
  if (has(text, /\burban|city|ನಗರ/i)) add('rural', false as never, 'Urban');
  if (has(text, /non[- ]?hostel|day scholar|ಡೇ ಸ್ಕಾಲರ್/i)) add('hosteller', false as never, 'Day scholar');

  if (has(text, /karnataka|ಕರ್ನಾಟಕ/i)) add('state', 'Karnataka', 'Karnataka');

  return { profile, fields, followUp: followUpFor(profile, lang) };
}

export function missingCriticalFields(profile: UserProfile): Array<keyof UserProfile> {
  return CRITICAL_FIELDS.filter((key) => profile[key] === undefined);
}

/** Human-readable chips derived from the current profile state. */
export function describeProfile(profile: UserProfile, lang: Lang): ExtractedField[] {
  const fields: ExtractedField[] = [];
  const add = (key: keyof UserProfile, value: unknown, display: string) => {
    if (value === undefined) return;
    fields.push({ key, label: LABELS[key] ?? key, display });
  };

  add('annualIncome', profile.annualIncome, `₹${(profile.annualIncome ?? 0).toLocaleString('en-IN')}`);
  add('category', profile.category, profile.category ?? '');
  add('educationLevel', profile.educationLevel, (profile.educationLevel ?? '').toUpperCase());
  add('course', profile.course, profile.course ?? '');
  add('stream', profile.stream, profile.stream ?? '');
  add('gender', profile.gender, profile.gender ?? '');
  add('age', profile.age, `${profile.age} ${lang === 'kn' ? 'ವರ್ಷ' : 'yrs'}`);
  const flagLabels: Array<[keyof UserProfile, boolean | undefined, string, string]> = [
    ['rural', profile.rural, lang === 'kn' ? 'ಗ್ರಾಮೀಣ' : 'Rural', lang === 'kn' ? 'ನಗರ' : 'Urban'],
    ['farmerChild', profile.farmerChild, lang === 'kn' ? 'ರೈತ ಕುಟುಂಬ' : 'Farmer family', lang === 'kn' ? 'ರೈತರಲ್ಲ' : 'Not farmer family'],
    ['labourFamily', profile.labourFamily, lang === 'kn' ? 'ಕಾರ್ಮಿಕ ಕುಟುಂಬ' : 'Labour family', lang === 'kn' ? 'ಕಾರ್ಮಿಕರಲ್ಲ' : 'Not labour family'],
    ['hosteller', profile.hosteller, lang === 'kn' ? 'ವಸತಿ ವಿದ್ಯಾರ್ಥಿ' : 'Hosteller', lang === 'kn' ? 'ಡೇ ಸ್ಕಾಲರ್' : 'Day scholar'],
    ['minority', profile.minority, lang === 'kn' ? 'ಅಲ್ಪಸಂಖ್ಯಾತ' : 'Minority', lang === 'kn' ? 'ಅಲ್ಪಸಂಖ್ಯಾತರಲ್ಲ' : 'Not minority'],
    ['pwd', profile.pwd, lang === 'kn' ? 'ಅಂಗವಿಕಲ' : 'PwD', lang === 'kn' ? 'ಅಂಗವಿಕಲರಲ್ಲ' : 'No disability'],
  ];
  for (const [key, value, yes, no] of flagLabels) add(key, value, value ? yes : no);
  add('state', profile.state, profile.state ?? '');
  return fields;
}
