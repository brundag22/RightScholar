import { deadlineStatus } from '../engine/matcher';
import type {
  Bio,
  Category,
  Criterion,
  DocOffice,
  DocRequirement,
  EducationLevel,
  Gender,
  Provider,
  Scheme,
  SchemeMeta,
  Stream,
} from '../types';

const bio = (en: string, kn: string): Bio => ({ en, kn });

export const LEVEL_RANK: Record<EducationLevel, number> = {
  school: 0,
  diploma: 1,
  ug: 2,
  pg: 3,
  phd: 4,
};

const LEVEL_LABEL: Record<EducationLevel, Bio> = {
  school: bio('School', 'ಶಾಲೆ'),
  diploma: bio('Diploma', 'ಡಿಪ್ಲೊಮಾ'),
  ug: bio('Undergraduate', 'ಪದವಿ'),
  pg: bio('Postgraduate', 'ಸ್ನಾತಕೋತ್ತರ'),
  phd: bio('PhD / Research', 'ಪಿಎಚ್‍ಡಿ / ಸಂಶೋಧನೆ'),
};

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/* ------------------------------------------------------------------ *
 * Criterion constructors — pure functions, no network, no AI.
 * ------------------------------------------------------------------ */

export const incomeMax = (max: number): Criterion => ({
  id: `income-${max}`,
  label: bio(
    `Annual family income ${inr(max)} or less`,
    `ವಾರ್ಷಿಕ ಕುಟುಂಬ ಆದಾಯ ${inr(max)} ಅಥವಾ ಕಡಿಮೆ`,
  ),
  evaluate: (p) =>
    p.annualIncome === undefined ? 'unknown' : p.annualIncome <= max ? 'met' : 'unmet',
});

export const inCategories = (categories: Category[]): Criterion => ({
  id: `category-${categories.join('-')}`,
  label: bio(
    `Category: ${categories.join(' / ')}`,
    `ವರ್ಗ: ${categories.join(' / ')}`,
  ),
  evaluate: (p) =>
    p.category === undefined ? 'unknown' : categories.includes(p.category) ? 'met' : 'unmet',
});

export const eduMin = (min: EducationLevel): Criterion => ({
  id: `education-${min}`,
  label: bio(
    `Studying ${LEVEL_LABEL[min].en} or above`,
    `${LEVEL_LABEL[min].kn} ಅಥವಾ ಹೆಚ್ಚಿನ ಶಿಕ್ಷಣ`,
  ),
  evaluate: (p) =>
    p.educationLevel === undefined
      ? 'unknown'
      : LEVEL_RANK[p.educationLevel] >= LEVEL_RANK[min]
        ? 'met'
        : 'unmet',
});

export const eduIs = (level: EducationLevel): Criterion => ({
  id: `education-is-${level}`,
  label: bio(`Studying at ${LEVEL_LABEL[level].en} level`, `${LEVEL_LABEL[level].kn} ಹಂತದಲ್ಲಿ ಶಿಕ್ಷಣ`),
  evaluate: (p) =>
    p.educationLevel === undefined ? 'unknown' : p.educationLevel === level ? 'met' : 'unmet',
});

export const genderIs = (gender: Gender): Criterion => ({
  id: `gender-${gender}`,
  label: bio(
    gender === 'female' ? 'Applicant is a woman / girl' : 'Applicant is a man / boy',
    gender === 'female' ? 'ಅರ್ಜಿದಾರರು ಮಹಿಳೆ / ಹುಡುಗಿ' : 'ಅರ್ಜಿದಾರರು ಪುರುಷ / ಹುಡುಗ',
  ),
  evaluate: (p) => (p.gender === undefined ? 'unknown' : p.gender === gender ? 'met' : 'unmet'),
});

export const streamIn = (streams: Stream[], label?: Bio): Criterion => ({
  id: `stream-${streams.join('-')}`,
  label: label ?? bio(`Stream: ${streams.join(' / ')}`, `ವಿಷಯ: ${streams.join(' / ')}`),
  evaluate: (p) =>
    p.stream === undefined ? 'unknown' : streams.includes(p.stream) ? 'met' : 'unmet',
});

type FlagKey = 'rural' | 'farmerChild' | 'labourFamily' | 'hosteller' | 'minority' | 'pwd';

export const flag = (key: FlagKey, label: Bio): Criterion => ({
  id: `flag-${key}`,
  label,
  evaluate: (p) => (p[key] === undefined ? 'unknown' : p[key] ? 'met' : 'unmet'),
});

export const anyOf = (id: string, label: Bio, ...options: Criterion[]): Criterion => ({
  id,
  label,
  hint: bio(
    `Satisfy any one of: ${options.map((o) => o.label.en).join(', ')}.`,
    `ಇವುಗಳಲ್ಲಿ ಯಾವುದಾದರೂ ಒಂದನ್ನು ಪೂರೈಸಬೇಕು: ${options.map((o) => o.label.kn).join(', ')}.`,
  ),
  evaluate: (p) => {
    const states = options.map((o) => o.evaluate(p));
    if (states.includes('met')) return 'met';
    if (states.every((s) => s === 'unmet')) return 'unmet';
    return 'unknown';
  },
});

/* ------------------------------------------------------------------ *
 * Document catalogue
 * ------------------------------------------------------------------ */

export const DOCUMENTS: Record<string, DocRequirement> = {
  'income-cert': {
    id: 'income-cert',
    name: bio('Income certificate', 'ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ'),
    office: 'Nadakacheri / Seva Sindhu',
    note: bio('Current financial year, issued by the Tahsildar.', 'ಪ್ರಸ್ತುತ ಆರ್ಥಿಕ ವರ್ಷ, ತಹಶೀಲ್ದಾರರಿಂದ ನೀಡಲ್ಪಟ್ಟದ್ದು.'),
  },
  'caste-cert': {
    id: 'caste-cert',
    name: bio('Caste / Category certificate', 'ಜಾತಿ / ವರ್ಗ ಪ್ರಮಾಣಪತ್ರ'),
    office: 'Nadakacheri / Seva Sindhu',
    note: bio('Must mention the exact category (SC / ST / 2A ...).', 'SC / ST / 2A ಮುಂತಾದ ನಿಖರ ವರ್ಗವನ್ನು ಹೊಂದಿರಬೇಕು.'),
  },
  'residence-cert': {
    id: 'residence-cert',
    name: bio('Residence certificate', 'ನಿವಾಸ ಪ್ರಮಾಣಪತ್ರ'),
    office: 'Nadakacheri / Seva Sindhu',
  },
  'minority-cert': {
    id: 'minority-cert',
    name: bio('Minority community certificate', 'ಅಲ್ಪಸಂಖ್ಯಾತ ಸಮುದಾಯ ಪ್ರಮಾಣಪತ್ರ'),
    office: 'Nadakacheri / Seva Sindhu',
  },
  'farmer-cert': {
    id: 'farmer-cert',
    name: bio('Farmer parent certificate (Raitha)', 'ರೈತ ಪೋಷಕರ ಪ್ರಮಾಣಪತ್ರ'),
    office: 'Nadakacheri / Seva Sindhu',
  },
  'labour-card': {
    id: 'labour-card',
    name: bio('Labour welfare card / registration', 'ಕಾರ್ಮಿಕ ಕಲ್ಯಾಣ ಕಾರ್ಡ್ / ನೋಂದಣಿ'),
    office: 'Nadakacheri / Seva Sindhu',
  },
  'disability-cert': {
    id: 'disability-cert',
    name: bio('Disability certificate (40% or more)', 'ಅಂಗವೈಕಲ್ಯ ಪ್ರಮಾಣಪತ್ರ (40% ಅಥವಾ ಹೆಚ್ಚು)'),
    office: 'Nadakacheri / Seva Sindhu',
  },
  bonafide: {
    id: 'bonafide',
    name: bio('Bonafide / course study certificate', 'ಬೋನಫೈಡ್ / ಶಿಕ್ಷಣ ಪ್ರಮಾಣಪತ್ರ'),
    office: 'College Office',
  },
  marksheet: {
    id: 'marksheet',
    name: bio('Previous year marksheet', 'ಹಿಂದಿನ ವರ್ಷದ ಅಂಕಪಟ್ಟಿ'),
    office: 'College Office',
  },
  'admission-receipt': {
    id: 'admission-receipt',
    name: bio('Admission / fee receipt', 'ಪ್ರವೇಶ / ಶುಲ್ಕ ರಶೀದಿ'),
    office: 'College Office',
  },
  'hostel-proof': {
    id: 'hostel-proof',
    name: bio('Hostel residence proof', 'ವಸತಿ ನಿಲಯ ನಿವಾಸ ಪುರಾವೆ'),
    office: 'College Office',
    note: bio('Signed by the hostel warden.', 'ವಸತಿ ನಿಲಯ ಮೇಲ್ವಿಚಾರಕರು ಸಹಿ ಮಾಡಿದದ್ದು.'),
  },
  'bank-passbook': {
    id: 'bank-passbook',
    name: bio('Bank passbook (first page)', 'ಬ್ಯಾಂಕ್ ಪಾಸ್‍ಬುಕ್ (ಮೊದಲ ಪುಟ)'),
    office: 'Bank / NPCI',
  },
  'aadhaar-seeded': {
    id: 'aadhaar-seeded',
    name: bio('Aadhaar-seeded bank account proof', 'ಆಧಾರ್-ಜೋಡಿತ ಬ್ಯಾಂಕ್ ಖಾತೆ ಪುರಾವೆ'),
    office: 'Bank / NPCI',
    note: bio('Verify seeding at your bank before applying.', 'ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಮೊದಲು ಬ್ಯಾಂಕ್‍ನಲ್ಲಿ ಜೋಡಣೆ ಪರಿಶೀಲಿಸಿ.'),
  },
  aadhaar: {
    id: 'aadhaar',
    name: bio('Aadhaar card', 'ಆಧಾರ್ ಕಾರ್ಡ್'),
    office: 'Personal Docs',
  },
  photo: {
    id: 'photo',
    name: bio('Passport-size photograph', 'ಪಾಸ್‍ಪೋರ್ಟ್ ಗಾತ್ರದ ಛಾಯಾಚಿತ್ರ'),
    office: 'Personal Docs',
  },
  'rd-number': {
    id: 'rd-number',
    name: bio('RD number (if available)', 'ಆರ್‍ಡಿ ಸಂಖ್ಯೆ (ಇದ್ದರೆ)'),
    office: 'Personal Docs',
  },
};

export const OFFICE_ORDER: DocOffice[] = [
  'Nadakacheri / Seva Sindhu',
  'College Office',
  'Bank / NPCI',
  'Personal Docs',
];

/* ------------------------------------------------------------------ *
 * Dataset
 * ------------------------------------------------------------------ */

interface SchemeSeed {
  id: string;
  en: string;
  kn: string;
  provider: Scheme['provider'];
  benefit: number;
  benefitEn: string;
  benefitKn: string;
  deadline: string;
  url: string;
  aboutEn: string;
  aboutKn: string;
  docs: string[];
  criteria: Criterion[];
  stepsEn: string[];
  stepsKn: string[];
  tagsEn: string;
  tagsKn: string;
  meta?: SchemeMeta;
}

const makeScheme = (s: SchemeSeed): Scheme => {
  const m = s.meta ?? META[s.id] ?? defaultMeta(s);
  const steps = s.stepsEn.map((step, i) => bio(step, s.stepsKn[i] ?? step));
  const criteria = s.criteria;
  return {
    id: s.id,
    name: s.en,
    name_kn: s.kn,
    provider: s.provider,
    benefit_amount: s.benefit,
    benefit_summary: s.benefitEn,
    benefit_summary_kn: s.benefitKn,
    year_launched: m.year_launched,
    ministry_or_department: m.ministry_or_department,
    portal_name: m.portal_name,
    portal_overview: m.portal_overview,
    renewal_rules: m.renewal_rules,
    common_rejection_reasons: m.common_rejection_reasons,
    deadline: s.deadline,
    status: deadlineStatus(s.deadline),
    last_verified_at: '2026-11-20',
    official_url: s.url,
    rules: criteria,
    required_document_ids: s.docs,
    application_steps: steps,
    // Legacy aliases retained for the list components.
    title: bio(s.en, s.kn),
    benefit: s.benefit,
    benefitLabel: bio(s.benefitEn, s.benefitKn),
    summary: bio(s.aboutEn, s.aboutKn),
    documents: s.docs,
    criteria,
    steps,
    tags: [bio(s.tagsEn, s.tagsKn)],
    verifiedOn: '2026-11-20',
    officialUrl: s.url,
  };
};

const SSP_URL = 'https://ssp.postmatric.karnataka.gov.in/';
const NSP_URL = 'https://scholarships.gov.in/';
const AICTE_URL = 'https://www.aicte-india.org/schemes/students';

const sspStepsEn = [
  'Register on the SSP portal with your student ID and Aadhaar-linked mobile number.',
  'Fill the post-matric application and upload income and category certificates.',
  'Submit the application to your college nodal officer for verification.',
  'Track approval and scholarship status on the SSP dashboard.',
];
const sspStepsKn = [
  'SSP ಪೋರ್ಟಲ್‍ನಲ್ಲಿ ವಿದ್ಯಾರ್ಥಿ ಐಡಿ ಮತ್ತು ಆಧಾರ್-ಜೋಡಿತ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯಿಂದ ನೋಂದಣಿ ಮಾಡಿ.',
  'ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ ಅರ್ಜಿಯನ್ನು ಭರ್ತಿ ಮಾಡಿ ಆದಾಯ ಮತ್ತು ವರ್ಗ ಪ್ರಮಾಣಪತ್ರಗಳನ್ನು ಅಪ್‍ಲೋಡ್ ಮಾಡಿ.',
  'ಪರಿಶೀಲನೆಗಾಗಿ ಅರ್ಜಿಯನ್ನು ಕಾಲೇಜು ನೋಡಲ್ ಅಧಿಕಾರಿಗೆ ಸಲ್ಲಿಸಿ.',
  'SSP ಡ್ಯಾಶ್‍ಬೋರ್ಡ್‍ನಲ್ಲಿ ಅನುಮೋದನೆ ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
];

const commonDocs = ['caste-cert', 'income-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'];

/* ------------------------------------------------------------------ *
 * Administrative metadata (curated, offline)
 * ------------------------------------------------------------------ */

const SSP_DEPT = 'Department of Backward Classes Welfare, Govt. of Karnataka';
const SOCIAL_DEPT = 'Department of Social Welfare, Govt. of Karnataka';
const NSP_DEPT = 'Ministry of Education, Govt. of India';
const AICTE_DEPT = 'All India Council for Technical Education (AICTE), Govt. of India';

const SSP_OVERVIEW =
  'The State Scholarship Portal is Karnataka’s single application window for post-matric scholarships. Applications open each academic year, are verified by the college nodal officer and the department, and approved amounts are paid by Direct Benefit Transfer into the student’s Aadhaar-seeded bank account.';
const NSP_OVERVIEW =
  'The National Scholarship Portal is the Government of India’s common scholarship application window. Students register once, submit scheme-specific applications within the announced window, and the sanctioned amount is credited through Direct Benefit Transfer after institute and ministry verification.';
const AICTE_OVERVIEW =
  'AICTE administers technical education scholarships through its student portal. Applications are submitted by the institution and student within the annual window; after verification, fee reimbursement or maintenance support is disbursed to the beneficiary’s bank account.';

const COMMON_REJECTIONS = [
  'Application submitted after the announced deadline',
  'Income or category certificate missing, expired, or not matching the claimed category',
  'Bank account not seeded with Aadhaar, causing DBT failure',
  'College bonafide or previous-year marksheet not uploaded',
];
const RENEWAL =
  'Renewal requires a fresh bonafide and marksheet each academic year, a current income certificate, satisfactory academic progress, and re-verification by the institution before the renewal window closes.';

const metaOf = (
  year_launched: number,
  ministry_or_department: string,
  portal_name: string,
  portal_overview: string,
  renewal_rules: string = RENEWAL,
  common_rejection_reasons: string[] = COMMON_REJECTIONS,
): SchemeMeta => ({
  year_launched,
  ministry_or_department,
  portal_name,
  portal_overview,
  renewal_rules,
  common_rejection_reasons,
});

const sspMeta = (year = 2018) => metaOf(year, SSP_DEPT, 'State Scholarship Portal (SSP)', SSP_OVERVIEW);
const nspMeta = (year = 2015) => metaOf(year, NSP_DEPT, 'National Scholarship Portal (NSP)', NSP_OVERVIEW);
const aicteMeta = (year = 2014) =>
  metaOf(year, AICTE_DEPT, 'AICTE Scholarship Portal (SAMS)', AICTE_OVERVIEW);

const META: Record<string, SchemeMeta> = {
  'ssp-sc-st': sspMeta(),
  'ssp-obc-1': sspMeta(2016),
  'ssp-obc-2a': sspMeta(2016),
  'ssp-obc-2b': sspMeta(2016),
  'ssp-obc-3a': sspMeta(2016),
  'ssp-obc-3b': sspMeta(2016),
  vidyasiri: metaOf(2014, SSP_DEPT, 'Vidyasiri Scholarship Portal',
    'Vidyasiri provides residential schooling and hostel support to students from backward classes. Applications are invited annually through the Vidyasiri portal, verified by the institution, and the approved hostel and maintenance amounts are paid by DBT.'),
  'labour-welfare': metaOf(2010, 'Karnataka Labour Welfare Board', 'KLWB Online Services',
    'The Labour Welfare Board supports the education of children of registered labourers. Applications are made online with a labour registration number and are disbursed by DBT after board verification.'),
  'raitha-vidya-nidhi': metaOf(2015, 'Department of Agriculture, Govt. of Karnataka', 'Raitha Vidya Nidhi Portal',
    'Raitha Vidya Nidhi assists children of farmer families in higher professional study. Applications open annually, are verified with a Raitha certificate from the Tahsildar, and benefits are credited by DBT.'),
  'arivu-loan': metaOf(2016, 'Department of Higher Education, Govt. of Karnataka', 'Arivu Education Loan Portal',
    'Arivu offers interest-free educational loans for professional courses in Karnataka. Applications are processed online with bank verification, and the sanctioned loan is disbursed directly to the institution or student account.'),
  'minority-postmatric': metaOf(2014, 'Minorities Welfare Department, Govt. of Karnataka', 'Karnataka Minority Scholarship Portal',
    'This scholarship supports minority community students in post-matriculate studies. Applications are verified by the department and the benefit is paid by DBT into the student’s bank account.'),
  'scst-prize-money': metaOf(2011, SOCIAL_DEPT, 'State Scholarship Portal (SSP)', SSP_OVERVIEW),
  'karnataka-pwd': metaOf(2012, 'Department of Empowerment of Persons with Disabilities, Govt. of Karnataka',
    'Karnataka PwD Scholarship Portal',
    'The disability scholarship supports persons with disabilities pursuing studies in Karnataka. Applications are verified using a valid disability certificate and income proof, and assistance is credited by DBT.'),
  'nsp-central-sector': nspMeta(2013),
  'aicte-pragati': aicteMeta(2014),
  'aicte-saksham': aicteMeta(2015),
  'aicte-swanath': aicteMeta(2018),
  'nsp-minority': nspMeta(2014),
  'top-class-scst': nspMeta(2011),
  nmms: nspMeta(2008),
  'pm-yasasvi': nspMeta(2021),
  'inspire-she': metaOf(2014, 'Department of Science and Technology, Govt. of India', 'INSPIRE Portal',
    'INSPIRE supports girls in science and engineering. Applications are submitted online with academic details and are paid as an annual scholarship after selection and verification.'),
  'begum-hazrat-mahal': nspMeta(2013),
};

function defaultMeta(s: SchemeSeed): SchemeMeta {
  if (s.provider === 'AICTE') return aicteMeta();
  if (s.provider === 'Central' || s.provider === 'UGC') return nspMeta();
  return sspMeta();
}

/** Compact seed helper for the expanded directory. */
interface QuickSeed {
  id: string;
  en: string;
  kn: string;
  provider: Provider;
  benefit: number;
  benefitEn: string;
  benefitKn: string;
  url: string;
  criteria: Criterion[];
  docs: string[];
  meta: SchemeMeta;
  aboutEn: string;
  aboutKn: string;
  tagsEn: string;
  tagsKn: string;
  deadline?: string;
  stepsEn?: string[];
  stepsKn?: string[];
}

const PORTAL_STEPS_EN = [
  'Register on the official portal using student or parent credentials.',
  'Complete the scheme application and upload the required certificates.',
  'Submit the application for institution / department verification.',
  'Track approval and payment status on the portal dashboard.',
];
const PORTAL_STEPS_KN = [
  'ವಿದ್ಯಾರ್ಥಿ ಅಥವಾ ಪೋಷಕರ ರುಚಿಪತ್ರದಿಂದ ಅಧಿಕೃತ ಪೋರ್ಟಲ್‍ನಲ್ಲಿ ನೋಂದಣಿ ಮಾಡಿ.',
  'ಯೋಜನೆಯ ಅರ್ಜಿ ಪೂರ್ಣಗೊಳಿಸಿ ಅಗತ್ಯ ಪ್ರಮಾಣಪತ್ರಗಳನ್ನು ಅಪ್‍ಲೋಡ್ ಮಾಡಿ.',
  'ಸಂಸ್ಥೆ / ಇಲಾಖೆ ಪರಿಶೀಲನೆಗಾಗಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.',
  'ಪೋರ್ಟಲ್‍ನಲ್ಲಿ ಅನುಮೋದನೆ ಮತ್ತು ಪಾವತಿ ಸ್ಥಿತಿ ಪರಿಶೀಲಿಸಿ.',
];

const quick = (seed: QuickSeed): Scheme =>
  makeScheme({
    ...seed,
    deadline: seed.deadline ?? '2027-03-30',
    stepsEn: seed.stepsEn ?? PORTAL_STEPS_EN,
    stepsKn: seed.stepsKn ?? PORTAL_STEPS_KN,
  });

export const SCHEMES: Scheme[] = [
  makeScheme({
    id: 'ssp-sc-st',
    en: 'SSP Post-Matric — SC / ST',
    kn: 'ಎಸ್‍ಎಸ್‍ಪಿ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ — ಎಸ್‍ಸಿ / ಎಸ್‍ಟಿ',
    provider: 'State',
    benefit: 50000,
    benefitEn: 'Up to ₹50,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹50,000 ವರೆಗೆ',
    deadline: '2027-03-31',
    url: SSP_URL,
    aboutEn: 'Karnataka State Scholarship for SC/ST students in post-matriculate courses.',
    aboutKn: 'ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ ಶಿಕ್ಷಣದಲ್ಲಿರುವ ಎಸ್‍ಸಿ/ಎಸ್‍ಟಿ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಕರ್ನಾಟಕ ರಾಜ್ಯ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.',
    docs: [...commonDocs, 'residence-cert'],
    criteria: [inCategories(['SC', 'ST']), incomeMax(250000), eduMin('diploma')],
    stepsEn: sspStepsEn,
    stepsKn: sspStepsKn,
    tagsEn: 'Tuition + maintenance',
    tagsKn: 'ಶುಲ್ಕ + ನಿರ್ವಹಣೆ',
  }),
  makeScheme({
    id: 'ssp-obc-1',
    en: 'SSP Post-Matric — OBC Cat-1',
    kn: 'ಎಸ್‍ಎಸ್‍ಪಿ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ — ಒಬಿಸಿ ವರ್ಗ-1',
    provider: 'State',
    benefit: 40000,
    benefitEn: 'Up to ₹40,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹40,000 ವರೆಗೆ',
    deadline: '2027-03-31',
    url: SSP_URL,
    aboutEn: 'Post-matric scholarship for OBC Category-1 students of Karnataka.',
    aboutKn: 'ಕರ್ನಾಟಕದ ಒಬಿಸಿ ವರ್ಗ-1 ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.',
    docs: commonDocs,
    criteria: [inCategories(['OBC-1']), incomeMax(150000), eduMin('diploma')],
    stepsEn: sspStepsEn,
    stepsKn: sspStepsKn,
    tagsEn: 'Fee reimbursement',
    tagsKn: 'ಶುಲ್ಕ ಮರುಪಾವತಿ',
  }),
  makeScheme({
    id: 'ssp-obc-2a',
    en: 'SSP Post-Matric — OBC 2A',
    kn: 'ಎಸ್‍ಎಸ್‍ಪಿ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ — ಒಬಿಸಿ 2ಎ',
    provider: 'State',
    benefit: 38000,
    benefitEn: 'Up to ₹38,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹38,000 ವರೆಗೆ',
    deadline: '2027-03-31',
    url: SSP_URL,
    aboutEn: 'Post-matric scholarship for OBC 2A students of Karnataka.',
    aboutKn: 'ಕರ್ನಾಟಕದ ಒಬಿಸಿ 2ಎ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.',
    docs: commonDocs,
    criteria: [inCategories(['OBC-2A']), incomeMax(150000), eduMin('diploma')],
    stepsEn: sspStepsEn,
    stepsKn: sspStepsKn,
    tagsEn: 'Fee reimbursement',
    tagsKn: 'ಶುಲ್ಕ ಮರುಪಾವತಿ',
  }),
  makeScheme({
    id: 'ssp-obc-2b',
    en: 'SSP Post-Matric — OBC 2B',
    kn: 'ಎಸ್‍ಎಸ್‍ಪಿ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ — ಒಬಿಸಿ 2ಬಿ',
    provider: 'State',
    benefit: 36000,
    benefitEn: 'Up to ₹36,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹36,000 ವರೆಗೆ',
    deadline: '2027-03-31',
    url: SSP_URL,
    aboutEn: 'Post-matric scholarship for OBC 2B students of Karnataka.',
    aboutKn: 'ಕರ್ನಾಟಕದ ಒಬಿಸಿ 2ಬಿ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.',
    docs: commonDocs,
    criteria: [inCategories(['OBC-2B']), incomeMax(150000), eduMin('diploma')],
    stepsEn: sspStepsEn,
    stepsKn: sspStepsKn,
    tagsEn: 'Fee reimbursement',
    tagsKn: 'ಶುಲ್ಕ ಮರುಪಾವತಿ',
  }),
  makeScheme({
    id: 'ssp-obc-3a',
    en: 'SSP Post-Matric — OBC 3A',
    kn: 'ಎಸ್‍ಎಸ್‍ಪಿ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ — ಒಬಿಸಿ 3ಎ',
    provider: 'State',
    benefit: 34000,
    benefitEn: 'Up to ₹34,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹34,000 ವರೆಗೆ',
    deadline: '2027-03-31',
    url: SSP_URL,
    aboutEn: 'Post-matric scholarship for OBC 3A students of Karnataka.',
    aboutKn: 'ಕರ್ನಾಟಕದ ಒಬಿಸಿ 3ಎ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.',
    docs: commonDocs,
    criteria: [inCategories(['OBC-3A']), incomeMax(150000), eduMin('diploma')],
    stepsEn: sspStepsEn,
    stepsKn: sspStepsKn,
    tagsEn: 'Fee reimbursement',
    tagsKn: 'ಶುಲ್ಕ ಮರುಪಾವತಿ',
  }),
  makeScheme({
    id: 'ssp-obc-3b',
    en: 'SSP Post-Matric — OBC 3B',
    kn: 'ಎಸ್‍ಎಸ್‍ಪಿ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ — ಒಬಿಸಿ 3ಬಿ',
    provider: 'State',
    benefit: 32000,
    benefitEn: 'Up to ₹32,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹32,000 ವರೆಗೆ',
    deadline: '2027-03-31',
    url: SSP_URL,
    aboutEn: 'Post-matric scholarship for OBC 3B students of Karnataka.',
    aboutKn: 'ಕರ್ನಾಟಕದ ಒಬಿಸಿ 3ಬಿ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.',
    docs: commonDocs,
    criteria: [inCategories(['OBC-3B']), incomeMax(150000), eduMin('diploma')],
    stepsEn: sspStepsEn,
    stepsKn: sspStepsKn,
    tagsEn: 'Fee reimbursement',
    tagsKn: 'ಶುಲ್ಕ ಮರುಪಾವತಿ',
  }),
  makeScheme({
    id: 'vidyasiri',
    en: 'Vidyasiri Hostel Scholarship',
    kn: 'ವಿದ್ಯಾಸಿರಿ ವಸತಿ ವಿದ್ಯಾರ್ಥಿ ವೇತನ',
    provider: 'State',
    benefit: 75000,
    benefitEn: 'Up to ₹75,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹75,000 ವರೆಗೆ',
    deadline: '2027-02-28',
    url: 'https://vidyasiri.karnataka.gov.in/',
    aboutEn: 'Residential school and hostel scholarship for backward-class students.',
    aboutKn: 'ಹಿಂದುಳಿದ ವರ್ಗದ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ವಸತಿ ಶಾಲೆ / ಹಾಸ್ಟೆಲ್ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.',
    docs: [...commonDocs, 'hostel-proof', 'residence-cert'],
    criteria: [
      inCategories(['SC', 'ST', 'OBC-1', 'OBC-2A', 'OBC-2B', 'OBC-3A', 'OBC-3B']),
      incomeMax(250000),
      eduMin('diploma'),
      flag('hosteller', bio('Hosteller status', 'ವಸತಿ ನಿಲಯದ ಸ್ಥಿತಿ')),
    ],
    stepsEn: [
      'Obtain a hostel bonafide from your institution’s warden.',
      'Apply on the Vidyasiri portal with category and income documents.',
      'Complete e-KYC through Seva Sindhu if prompted.',
      'Track sanction and hostel fee payment on the portal.',
    ],
    stepsKn: [
      'ನಿಮ್ಮ ಸಂಸ್ಥೆಯ ಮೇಲ್ವಿಚಾರಕರಿಂದ ಹಾಸ್ಟೆಲ್ ಬೋನಫೈಡ್ ಪಡೆಯಿರಿ.',
      'ವಿದ್ಯಾಸಿರಿ ಪೋರ್ಟಲ್‍ನಲ್ಲಿ ವರ್ಗ ಮತ್ತು ಆದಾಯ ದಾಖಲೆಗಳೊಂದಿಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.',
      'ಕೇಳಲಾಗಿದ್ದರೆ ಸೇವಾ ಸಿಂಧು ಮೂಲಕ ಇ-ಕೆವೈಸಿ ಪೂರ್ಣಗೊಳಿಸಿ.',
      'ಪೋರ್ಟಲ್‍ನಲ್ಲಿ ಅನುಮೋದನೆ ಮತ್ತು ಹಾಸ್ಟೆಲ್ ಶುಲ್ಕ ಪಾವತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
    ],
    tagsEn: 'Hostel + books',
    tagsKn: 'ಹಾಸ್ಟೆಲ್ + ಪುಸ್ತಕ',
  }),
  makeScheme({
    id: 'labour-welfare',
    en: 'Karnataka Labour Welfare Board Scholarship',
    kn: 'ಕರ್ನಾಟಕ ಕಾರ್ಮಿಕ ಕಲ್ಯಾಣ ಮಂಡಳಿ ವಿದ್ಯಾರ್ಥಿ ವೇತನ',
    provider: 'State',
    benefit: 25000,
    benefitEn: 'Up to ₹25,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹25,000 ವರೆಗೆ',
    deadline: '2027-01-15',
    url: 'https://klwb.karnataka.gov.in/',
    aboutEn: 'Scholarship for children of registered labourers in Karnataka.',
    aboutKn: 'ಕರ್ನಾಟಕದ ನೋಂದಣಿಯಾದ ಕಾರ್ಮಿಕರ ಮಕ್ಕಳಿಗೆ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.',
    docs: ['labour-card', 'income-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    criteria: [
      flag('labourFamily', bio('Parent registered as a labourer', 'ಪೋಷಕರು ಕಾರ್ಮಿಕರಾಗಿ ನೋಂದಣಿಯಾಗಿರಬೇಕು')),
      incomeMax(250000),
      eduMin('school'),
    ],
    stepsEn: [
      'Confirm your parent’s labour registration number is active.',
      'Apply on the KLWB portal with the labour card and study proof.',
      'Upload bank details for direct benefit transfer.',
      'Check the sanction list published on the board website.',
    ],
    stepsKn: [
      'ನಿಮ್ಮ ಪೋಷಕರ ಕಾರ್ಮಿಕ ನೋಂದಣಿ ಸಂಖ್ಯೆ ಸಕ್ರಿಯವಾಗಿದೆಯೆ ಖಚಿತಪಡಿಸಿ.',
      'KLWB ಪೋರ್ಟಲ್‍ನಲ್ಲಿ ಕಾರ್ಮಿಕ ಕಾರ್ಡ್ ಮತ್ತು ಶಿಕ್ಷಣ ಪುರಾವೆಯೊಂದಿಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.',
      'ನೇರ ಲಾಭ ವರ್ಗಾವಣೆಗಾಗಿ ಬ್ಯಾಂಕ್ ವಿವರಗಳನ್ನು ಅಪ್‍ಲೋಡ್ ಮಾಡಿ.',
      'ಮಂಡಳಿಯ ವೆಬ್‍ಸೈಟ್‍ನಲ್ಲಿ ಪ್ರಕಟಿಸಲಾದ ಅನುಮೋದನೆ ಪಟ್ಟಿ ಪರಿಶೀಲಿಸಿ.',
    ],
    tagsEn: 'Parent must be registered',
    tagsKn: 'ಪೋಷಕರ ನೋಂದಣಿ ಅತ್ಯಗತ್ಯ',
  }),
  makeScheme({
    id: 'raitha-vidya-nidhi',
    en: 'Raitha Vidya Nidhi',
    kn: 'ರೈತ ವಿದ್ಯಾ ನಿಧಿ',
    provider: 'State',
    benefit: 50000,
    benefitEn: 'Up to ₹50,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹50,000 ವರೆಗೆ',
    deadline: '2027-02-10',
    url: 'https://raithavidyanidhi.karnataka.gov.in/',
    aboutEn: 'Educational assistance for children of farmer families in Karnataka.',
    aboutKn: 'ಕರ್ನಾಟಕದ ರೈತ ಕುಟುಂಬಗಳ ಮಕ್ಕಳಿಗೆ ಶೈಕ್ಷಣಿಕ ನೆರವು.',
    docs: ['farmer-cert', 'income-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    criteria: [
      flag('farmerChild', bio('Child of a farmer family', 'ರೈತ ಕುಟುಂಬದ ಮಗು')),
      flag('rural', bio('Rural family', 'ಗ್ರಾಮೀಣ ಕುಟುಂಬ')),
      incomeMax(200000),
      eduMin('ug'),
    ],
    stepsEn: [
      'Get a Raitha certificate from your Tahsildar’s office.',
      'Register on the Raitha Vidya Nidhi portal.',
      'Upload the farmer certificate, income proof and admission receipt.',
      'Submit and note the application reference number for tracking.',
    ],
    stepsKn: [
      'ತಹಶೀಲ್ದಾರ್ ಕಚೇರಿಯಿಂದ ರೈತ ಪ್ರಮಾಣಪತ್ರ ಪಡೆಯಿರಿ.',
      'ರೈತ ವಿದ್ಯಾ ನಿಧಿ ಪೋರ್ಟಲ್‍ನಲ್ಲಿ ನೋಂದಣಿ ಮಾಡಿ.',
      'ರೈತ ಪ್ರಮಾಣಪತ್ರ, ಆದಾಯ ಪುರಾವೆ ಮತ್ತು ಪ್ರವೇಶ ರಶೀದಿ ಅಪ್‍ಲೋಡ್ ಮಾಡಿ.',
      'ಅರ್ಜಿ ಸಲ್ಲಿಸಿ ಟ್ರ್ಯಾಕಿಂಗ್‍ಗಾಗಿ ಉಲ್ಲೇಖ ಸಂಖ್ಯೆಯನ್ನು ಗಮನಿಸಿ.',
    ],
    tagsEn: 'Farmer families',
    tagsKn: 'ರೈತ ಮಕ್ಕಳು',
  }),
  makeScheme({
    id: 'arivu-loan',
    en: 'Arivu Educational Loan Scheme',
    kn: 'ಅರಿವು ಶೈಕ್ಷಣಿಕ ಸಾಲ ಯೋಜನೆ',
    provider: 'State',
    benefit: 400000,
    benefitEn: 'Loan up to ₹4,00,000',
    benefitKn: '₹4,00,000 ವರೆಗೆ ಸಾಲ',
    deadline: '2027-03-15',
    url: 'https://arivu.karnataka.gov.in/',
    aboutEn: 'Interest-free education loan for Karnataka students in professional courses.',
    aboutKn: 'ಕರ್ನಾಟಕದ ವೃತ್ತಿಪರ ಕೋರ್ಸ್ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಬಡ್ಡಿ-ರಹಿತ ಶೈಕ್ಷಣಿಕ ಸಾಲ.',
    docs: ['income-cert', 'bonafide', 'admission-receipt', 'bank-passbook', 'aadhaar'],
    criteria: [incomeMax(600000), eduMin('diploma')],
    stepsEn: [
      'Check that your course is on the approved professional-course list.',
      'Apply on the Arivu portal with admission and fee details.',
      'Complete bank verification and execute the loan agreement.',
      'Submit progress reports each academic year to keep the loan active.',
    ],
    stepsKn: [
      'ನಿಮ್ಮ ಕೋರ್ಸ್ ಅನುಮೋದಿತ ವೃತ್ತಿಪರ ಕೋರ್ಸ್ ಪಟ್ಟಿಯಲ್ಲಿದೆಯೆ ಪರಿಶೀಲಿಸಿ.',
      'ಅರಿವು ಪೋರ್ಟಲ್‍ನಲ್ಲಿ ಪ್ರವೇಶ ಮತ್ತು ಶುಲ್ಕ ವಿವರಗಳೊಂದಿಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.',
      'ಬ್ಯಾಂಕ್ ಪರಿಶೀಲನೆ ಪೂರ್ಣಗೊಳಿಸಿ ಸಾಲ ಒಪ್ಪಂದಕ್ಕೆ ಸಹಿ ಮಾಡಿ.',
      'ಸಾಲ ಸಕ್ರಿಯವಾಗಿಡಲು ಪ್ರತಿ ಶೈಕ್ಷಣಿಕ ವರ್ಷ ಪ್ರಗತಿ ವರದಿ ಸಲ್ಲಿಸಿ.',
    ],
    tagsEn: 'Interest-free loan',
    tagsKn: 'ಬಡ್ಡಿ-ರಹಿತ ಸಾಲ',
  }),
  makeScheme({
    id: 'minority-postmatric',
    en: 'Karnataka Minority Post-Matric Scholarship',
    kn: 'ಕರ್ನಾಟಕ ಅಲ್ಪಸಂಖ್ಯಾತ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ ವಿದ್ಯಾರ್ಥಿ ವೇತನ',
    provider: 'State',
    benefit: 45000,
    benefitEn: 'Up to ₹45,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹45,000 ವರೆಗೆ',
    deadline: '2027-03-20',
    url: 'https://mosc.karnataka.gov.in/',
    aboutEn: 'Post-matric scholarship for minority community students of Karnataka.',
    aboutKn: 'ಕರ್ನಾಟಕದ ಅಲ್ಪಸಂಖ್ಯಾತ ಸಮುದಾಯದ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.',
    docs: [...commonDocs, 'minority-cert'],
    criteria: [
      flag('minority', bio('Minority community', 'ಅಲ್ಪಸಂಖ್ಯಾತ ಸಮುದಾಯ')),
      incomeMax(250000),
      eduMin('diploma'),
    ],
    stepsEn: [
      'Obtain a minority community certificate from Nadakacheri.',
      'Register on the minority scholarship portal.',
      'Upload income, community and study certificates.',
      'Submit and verify bank seeding for DBT payment.',
    ],
    stepsKn: [
      'ನಡಕಚೇರಿಯಿಂದ ಅಲ್ಪಸಂಖ್ಯಾತ ಪ್ರಮಾಣಪತ್ರ ಪಡೆಯಿರಿ.',
      'ಅಲ್ಪಸಂಖ್ಯಾತ ವಿದ್ಯಾರ್ಥಿ ವೇತನ ಪೋರ್ಟಲ್‍ನಲ್ಲಿ ನೋಂದಣಿ ಮಾಡಿ.',
      'ಆದಾಯ, ಸಮುದಾಯ ಮತ್ತು ಶಿಕ್ಷಣ ಪ್ರಮಾಣಪತ್ರಗಳನ್ನು ಅಪ್‍ಲೋಡ್ ಮಾಡಿ.',
      'ಡಿಬಿಟಿ ಪಾವತಿಗಾಗಿ ಬ್ಯಾಂಕ್ ಜೋಡಣೆ ಪರಿಶೀಲಿಸಿ.',
    ],
    tagsEn: 'Minority communities',
    tagsKn: 'ಅಲ್ಪಸಂಖ್ಯಾತರು',
  }),
  makeScheme({
    id: 'scst-prize-money',
    en: 'SC / ST Prize Money Scheme',
    kn: 'ಎಸ್‍ಸಿ / ಎಸ್‍ಟಿ ಬಹುಮಾನ ಹಣ ಯೋಜನೆ',
    provider: 'State',
    benefit: 25000,
    benefitEn: '₹25,000 one-time',
    benefitKn: '₹25,000 ಏಕಕಾಲಿಕ',
    deadline: '2026-12-08',
    url: SSP_URL,
    aboutEn: 'One-time prize money for SC/ST students admitted to professional programmes.',
    aboutKn: 'ಎಸ್‍ಸಿ/ಎಸ್‍ಟಿ ವಿದ್ಯಾರ್ಥಿಗಳು ವೃತ್ತಿಪರ ಕೋರ್ಸ್‍ಗಳಿಗೆ ಸೇರಿದಾಗ ಏಕಕಾಲಿಕ ಬಹುಮಾನ.',
    docs: ['caste-cert', 'bonafide', 'admission-receipt', 'bank-passbook', 'aadhaar'],
    criteria: [inCategories(['SC', 'ST']), eduMin('ug')],
    stepsEn: [
      'Confirm your admission to an approved professional course.',
      'Apply on the SSP portal within the deadline.',
      'Attach caste certificate and admission receipt.',
      'The one-time amount is credited directly to your Aadhaar-seeded account.',
    ],
    stepsKn: [
      'ಅನುಮೋದಿತ ವೃತ್ತಿಪರ ಕೋರ್ಸ್‍ಗೆ ಪ್ರವೇಶ ಖಚಿತಪಡಿಸಿ.',
      'ಗಡುವಿನೊಳಗೆ SSP ಪೋರ್ಟಲ్‍ನಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.',
      'ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ ಮತ್ತು ಪ್ರವೇಶ ರಶೀದಿ ಲಗತ್ತಿಸಿ.',
      'ಏಕಕಾಲಿಕ ಮೊತ್ತವು ಆಧಾರ್-ಜೋಡಿತ ಖಾತೆಗೆ ನೇರವಾಗಿ ಜಮೆಯಾಗುತ್ತದೆ.',
    ],
    tagsEn: 'One-time award',
    tagsKn: 'ಏಕಕಾಲಿಕ ಪುರಸ್ಕಾರ',
  }),
  makeScheme({
    id: 'karnataka-pwd',
    en: 'Karnataka PwD Scholarship',
    kn: 'ಕರ್ನಾಟಕ ಅಂಗವಿಕಲ ವಿದ್ಯಾರ್ಥಿ ವೇತನ',
    provider: 'State',
    benefit: 30000,
    benefitEn: 'Up to ₹30,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹30,000 ವರೆಗೆ',
    deadline: '2027-02-25',
    url: 'https://pwd.karnataka.gov.in/',
    aboutEn: 'Scholarship for persons with disabilities pursuin­g studies in Karnataka.',
    aboutKn: 'ಕರ್ನಾಟಕದಲ್ಲಿ ಶಿಕ್ಷಣ ಪಡೆಯುತ್ತಿರುವ ಅಂಗವಿಕಲ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.',
    docs: ['disability-cert', 'income-cert', 'bonafide', 'bank-passbook', 'aadhaar'],
    criteria: [
      flag('pwd', bio('Person with disability (40% or more)', 'ಅಂಗವಿಕಲತೆ (40% ಅಥವಾ ಹೆಚ್ಚು)')),
      incomeMax(500000),
      eduMin('school'),
    ],
    stepsEn: [
      'Hold a valid disability certificate issued by the competent authority.',
      'Apply on the Karnataka PwD scholarship portal.',
      'Upload disability, income and study certificates.',
      'Use the disability ID for rejuvenation / annual renewal.',
    ],
    stepsKn: [
      'ಸಮರ್ಥ ಅಧಿಕಾರಿಯಿಂದ ನೀಡಲಾದ ಸಿಂಧುವಾದ ಅಂಗವಿಕಲತೆ ಪ್ರಮಾಣಪತ್ರ ಹೊಂದಿರಿ.',
      'ಕರ್ನಾಟಕ ಅಂಗವಿಕಲ ವಿದ್ಯಾರ್ಥಿ ವೇತನ ಪೋರ್ಟಲ್‍ನಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.',
      'ಅಂಗವಿಕಲತೆ, ಆದಾಯ ಮತ್ತು ಶಿಕ್ಷಣ ಪ್ರಮಾಣಪತ್ರಗಳನ್ನು ಅಪ್‍ಲೋಡ್ ಮಾಡಿ.',
      'ವಾರ್ಷಿಕ ನವೀಕರಣಕ್ಕಾಗಿ ಅಂಗವಿಕಲತೆ ಐಡಿ ಬಳಸಿ.',
    ],
    tagsEn: 'Inclusive education',
    tagsKn: 'ಸಮಾವೇಶಿ ಶಿಕ್ಷಣ',
  }),
  makeScheme({
    id: 'nsp-central-sector',
    en: 'NSP Central Sector Scholarship',
    kn: 'ಎನ್‍ಎಸ್‍ಪಿ ಕೇಂದ್ರ ಕ್ಷೇತ್ರ ವಿದ್ಯಾರ್ಥಿ ವೇತನ',
    provider: 'Central',
    benefit: 20000,
    benefitEn: 'Up to ₹20,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹20,000 ವರೆಗೆ',
    deadline: '2027-01-31',
    url: NSP_URL,
    aboutEn: 'Merit-cum-means scholarship for undergraduate students across India.',
    aboutKn: 'ಭಾರತಾದ್ಯಂತ ಪದವಿ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಅರ್ಹತೆ-ಆದಾಯ ಆಧಾರಿತ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.',
    docs: ['income-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    criteria: [incomeMax(250000), eduMin('ug')],
    stepsEn: [
      'Register on the National Scholarship Portal (NSP).',
      'Fill the Central Sector Scholarship application before the deadline.',
      'Upload income certificate and previous marksheet.',
      'Complete institute verification and Aadhaar e-KYC.',
    ],
    stepsKn: [
      'ರಾಷ್ಟ್ರೀಯ ವಿದ್ಯಾರ್ಥಿ ವೇತನ ಪೋರ್ಟಲ್ (NSP) ನಲ್ಲಿ ನೋಂದಣಿ ಮಾಡಿ.',
      'ಗಡುವಿನ ಮೊದಲು ಕೇಂದ್ರ ಕ್ಷೇತ್ರ ವಿದ್ಯಾರ್ಥಿ ವೇತನ ಅರ್ಜಿ ಭರ್ತಿ ಮಾಡಿ.',
      'ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ ಮತ್ತು ಹಿಂದಿನ ಅಂಕಪಟ್ಟಿ ಅಪ್‍ಲೋಡ್ ಮಾಡಿ.',
      'ಸಂಸ್ಥೆಯ ಪರಿಶೀಲನೆ ಮತ್ತು ಆಧಾರ್ ಇ-ಕೆವೈಸಿ ಪೂರ್ಣಗೊಳಿಸಿ.',
    ],
    tagsEn: 'Merit + means',
    tagsKn: 'ಅರ್ಹತೆ + ಆದಾಯ',
  }),
  makeScheme({
    id: 'aicte-pragati',
    en: 'AICTE Pragati Scholarship',
    kn: 'ಎಐಸಿಟಿಇ ಪ್ರಗತಿ ವಿದ್ಯಾರ್ಥಿ ವೇತನ',
    provider: 'AICTE',
    benefit: 50000,
    benefitEn: '₹50,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹50,000',
    deadline: '2027-02-15',
    url: AICTE_URL,
    aboutEn: 'Scholarship for girl students in AICTE-approved technical programmes.',
    aboutKn: 'AICTE ಅನುಮೋದಿತ ತಾಂತ್ರಿಕ ಕೋರ್ಸ್‍ಗಳಲ್ಲಿರುವ ವಿದ್ಯಾರ್ಥಿನಿಯರಿಗೆ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.',
    docs: ['income-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    criteria: [
      genderIs('female'),
      eduMin('diploma'),
      incomeMax(800000),
      streamIn(['engineering', 'science'], bio('Technical / science stream', 'ತಾಂತ್ರಿಕ / ವಿಜ್ಞಾನ ವಿಷಯ')),
    ],
    stepsEn: [
      'Confirm your institution and course are AICTE-approved.',
      'Register on the AICTE scholarship portal (SAMS).',
      'Fill Pragati details and upload income proof.',
      'Complete verification through the institute nodal officer.',
    ],
    stepsKn: [
      'ನಿಮ್ಮ ಸಂಸ್ಥೆ ಮತ್ತು ಕೋರ್ಸ್ AICTE ಅನುಮೋದಿತವೇ ಎಂದು ಖಚಿತಪಡಿಸಿ.',
      'AICTE ವಿದ್ಯಾರ್ಥಿ ವೇತನ ಪೋರ್ಟಲ್ (SAMS) ನಲ್ಲಿ ನೋಂದಣಿ ಮಾಡಿ.',
      'ಪ್ರಗತಿ ವಿವರಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿ ಆದಾಯ ಪುರಾವೆ ಅಪ್‍ಲೋಡ್ ಮಾಡಿ.',
      'ಸಂಸ್ಥೆಯ ನೋಡಲ್ ಅಧಿಕಾರಿಯಿಂದ ಪರಿಶೀಲನೆ ಪೂರ್ಣಗೊಳಿಸಿ.',
    ],
    tagsEn: 'For women in tech',
    tagsKn: 'ತಂತ್ರಜ್ಞಾನದ ವಿದ್ಯಾರ್ಥಿನಿಯರು',
  }),
  makeScheme({
    id: 'aicte-saksham',
    en: 'AICTE Saksham Scholarship',
    kn: 'ಎಐಸಿಟಿಇ ಸಕ್ಷಮ ವಿದ್ಯಾರ್ಥಿ ವೇತನ',
    provider: 'AICTE',
    benefit: 50000,
    benefitEn: '₹50,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹50,000',
    deadline: '2027-02-15',
    url: AICTE_URL,
    aboutEn: 'Scholarship for differently-abled students in technical programmes.',
    aboutKn: 'ತಾಂತ್ರಿಕ ಕೋರ್ಸ್‍ಗಳಲ್ಲಿರುವ ಅಂಗವಿಕಲ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.',
    docs: ['disability-cert', 'income-cert', 'bonafide', 'bank-passbook', 'aadhaar'],
    criteria: [
      flag('pwd', bio('Person with disability (40% or more)', 'ಅಂಗವಿಕಲತೆ (40% ಅಥವಾ ಹೆಚ್ಚು)')),
      eduMin('diploma'),
      incomeMax(800000),
    ],
    stepsEn: [
      'Ensure your disability certificate is valid and at least 40%.',
      'Register on the AICTE scholarship portal (SAMS).',
      'Fill Saksham details and upload the disability certificate.',
      'Complete institute-level verification.',
    ],
    stepsKn: [
      'ಅಂಗವಿಕಲತೆ ಪ್ರಮಾಣಪತ್ರ ಸಿಂಧುವಾಗಿದ್ದು 40% ಅಥವಾ ಹೆಚ್ಚು ಇದೆಯೆ ಖಚಿತಪಡಿಸಿ.',
      'AICTE ವಿದ್ಯಾರ್ಥಿ ವೇತನ ಪೋರ್ಟಲ್ (SAMS) ನಲ್ಲಿ ನೋಂದಣಿ ಮಾಡಿ.',
      'ಸಕ್ಷಮ ವಿವರಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿ ಅಂಗವಿಕಲತೆ ಪ್ರಮಾಣಪತ್ರ ಅಪ್‍ಲೋಡ್ ಮಾಡಿ.',
      'ಸಂಸ್ಥೆಯ ಹಂತದ ಪರಿಶೀಲನೆ ಪೂರ್ಣಗೊಳಿಸಿ.',
    ],
    tagsEn: 'Accessibility support',
    tagsKn: 'ಪ್ರವೇಶ ಬೆಂಬಲ',
  }),
  makeScheme({
    id: 'aicte-swanath',
    en: 'AICTE Swanath Scholarship',
    kn: 'ಎಐಸಿಟಿಇ ಸ್ವನಾಥ ವಿದ್ಯಾರ್ಥಿ ವೇತನ',
    provider: 'AICTE',
    benefit: 50000,
    benefitEn: '₹50,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹50,000',
    deadline: '2027-02-15',
    url: AICTE_URL,
    aboutEn: 'For SC/ST and orphan students in technical education.',
    aboutKn: 'ತಾಂತ್ರಿಕ ಶಿಕ್ಷಣದಲ್ಲಿರುವ ಎಸ್‍ಸಿ/ಎಸ್‍ಟಿ ಮತ್ತು ಅನಾಥ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ.',
    docs: ['caste-cert', 'income-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    criteria: [inCategories(['SC', 'ST']), eduMin('diploma'), incomeMax(800000)],
    stepsEn: [
      'Confirm SC/ST or orphan status with a valid certificate.',
      'Register on the AICTE scholarship portal (SAMS).',
      'Fill Swanath details and upload category proof.',
      'Complete institute-level verification.',
    ],
    stepsKn: [
      'ಸಿಂಧುವಾದ ಪ್ರಮಾಣಪತ್ರದಿಂದ ಎಸ್‍ಸಿ/ಎಸ್‍ಟಿ ಅಥವಾ ಅನಾಥ ಸ್ಥಿತಿ ಖಚಿತಪಡಿಸಿ.',
      'AICTE ವಿದ್ಯಾರ್ಥಿ ವೇತನ ಪೋರ್ಟಲ್ (SAMS) ನಲ್ಲಿ ನೋಂದಣಿ ಮಾಡಿ.',
      'ಸ್ವನಾಥ ವಿವರಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿ ವರ್ಗ ಪುರಾವೆ ಅಪ್‍ಲೋಡ್ ಮಾಡಿ.',
      'ಸಂಸ್ಥೆಯ ಹಂತದ ಪರಿಶೀಲನೆ ಪೂರ್ಣಗೊಳಿಸಿ.',
    ],
    tagsEn: 'SC / ST technical',
    tagsKn: 'ಎಸ್‍ಸಿ / ಎಸ್‍ಟಿ ತಾಂತ್ರಿಕ',
  }),
  makeScheme({
    id: 'nsp-minority',
    en: 'NSP Minority Post-Matric Scholarship',
    kn: 'ಎನ್‍ಎಸ್‍ಪಿ ಅಲ್ಪಸಂಖ್ಯಾತ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್',
    provider: 'Central',
    benefit: 30000,
    benefitEn: 'Up to ₹30,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹30,000 ವರೆಗೆ',
    deadline: '2027-03-10',
    url: NSP_URL,
    aboutEn: 'Central scholarship for minority community students after Class 10.',
    aboutKn: '10ನೇ ತರಗತಿಯ ನಂತರ ಅಲ್ಪಸಂಖ್ಯಾತ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಕೇಂದ್ರ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.',
    docs: ['minority-cert', 'income-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    criteria: [
      flag('minority', bio('Minority community', 'ಅಲ್ಪಸಂಖ್ಯಾತ ಸಮುದಾಯ')),
      incomeMax(250000),
      eduMin('diploma'),
    ],
    stepsEn: [
      'Register on the National Scholarship Portal (NSP).',
      'Select the Minority Post-Matric scheme.',
      'Upload minority and income certificates.',
      'Complete e-KYC and institute verification.',
    ],
    stepsKn: [
      'ರಾಷ್ಟ್ರೀಯ ವಿದ್ಯಾರ್ಥಿ ವೇತನ ಪೋರ್ಟಲ್ (NSP) ನಲ್ಲಿ ನೋಂದಣಿ ಮಾಡಿ.',
      'ಅಲ್ಪಸಂಖ್ಯಾತ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ ಯೋಜನೆಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿ.',
      'ಅಲ್ಪಸಂಖ್ಯಾತ ಮತ್ತು ಆದಾಯ ಪ್ರಮಾಣಪತ್ರಗಳನ್ನು ಅಪ್‍ಲೋಡ್ ಮಾಡಿ.',
      'ಇ-ಕೆವೈಸಿ ಮತ್ತು ಸಂಸ್ಥೆಯ ಪರಿಶೀಲನೆ ಪೂರ್ಣಗೊಳಿಸಿ.',
    ],
    tagsEn: 'Central DBT',
    tagsKn: 'ಕೇಂದ್ರ ಡಿಬಿಟಿ',
  }),
  makeScheme({
    id: 'top-class-scst',
    en: 'Top Class Education for SC/ST',
    kn: 'ಎಸ್‍ಸಿ / ಎಸ್‍ಟಿಗಾಗಿ ಉನ್ನತ ದರ್ಜೆ ಶಿಕ್ಷಣ',
    provider: 'Central',
    benefit: 200000,
    benefitEn: 'Up to ₹2,00,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹2,00,000 ವರೆಗೆ',
    deadline: '2027-01-20',
    url: NSP_URL,
    aboutEn: 'Premier institutions scholarship covering full fees for SC/ST students.',
    aboutKn: 'ಎಸ್‍ಸಿ/ಎಸ್‍ಟಿ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಪ್ರತಿಷ್ಠಿತ ಸಂಸ್ಥೆಗಳಲ್ಲಿ ಸಂಪೂರ್ಣ ಶುಲ್ಕ ವಹನ.',
    docs: ['caste-cert', 'income-cert', 'bonafide', 'admission-receipt', 'bank-passbook', 'aadhaar'],
    criteria: [inCategories(['SC', 'ST']), eduMin('ug'), incomeMax(500000)],
    stepsEn: [
      'Secure admission in a listed premier institution.',
      'Apply on NSP under Top Class Education for SC/ST.',
      'Upload admission letter, caste and income certificates.',
      'Complete verification; fees are reimbursed to the institution.',
    ],
    stepsKn: [
      'ಪಟ್ಟಿ ಮಾಡಲಾದ ಪ್ರತಿಷ್ಠಿತ ಸಂಸ್ಥೆಯಲ್ಲಿ ಪ್ರವೇಶ ಪಡೆಯಿರಿ.',
      'NSP ನಲ್ಲಿ ಎಸ್‍ಸಿ/ಎಸ್‍ಟಿಗಾಗಿ ಉನ್ನತ ದರ್ಜೆ ಶಿಕ್ಷಣ ಯೋಜನೆಯಡಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.',
      'ಪ್ರವೇಶ ಪತ್ರ, ಜಾತಿ ಮತ್ತು ಆದಾಯ ಪ್ರಮಾಣಪತ್ರಗಳನ್ನು ಅಪ್‍ಲೋಡ್ ಮಾಡಿ.',
      'ಪರಿಶೀಲನೆ ಪೂರ್ಣಗೊಂಡ ನಂತರ ಶುಲ್ಕ ಸಂಸ್ಥೆಗೆ ಮರುಪಾವತಿಯಾಗುತ್ತದೆ.',
    ],
    tagsEn: 'Full fee coverage',
    tagsKn: 'ಸಂಪೂರ್ಣ ಶುಲ್ಕ ವಹನ',
  }),
  makeScheme({
    id: 'nmms',
    en: 'NMMS Scholarship (Class 8)',
    kn: 'ಎನ್‍ಎಂ‍ಎಂ‍ಎಸ್ ವಿದ್ಯಾರ್ಥಿ ವೇತನ (8ನೇ ತರಗತಿ)',
    provider: 'Central',
    benefit: 12000,
    benefitEn: '₹12,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹12,000',
    deadline: '2026-12-12',
    url: NSP_URL,
    aboutEn: 'National Means Merit Scholarship for Class 8 students from eligible families.',
    aboutKn: 'ಅರ್ಹ ಕುಟುಂಬಗಳ 8ನೇ ತರಗತಿ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ರಾಷ್ಟ್ರೀಯ ಸಾಧನ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.',
    docs: ['income-cert', 'caste-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    criteria: [eduIs('school'), incomeMax(300000)],
    stepsEn: [
      'Appear for the state NMMS selection test through your school.',
      'Qualify the test and obtain the school’s recommendation.',
      'Apply on NSP with income and caste proof.',
      'Complete school and department verification.',
    ],
    stepsKn: [
      'ನಿಮ್ಮ ಶಾಲೆಯ ಮೂಲಕ ರಾಜ್ಯ NMMS ಆಯ್ಕೆ ಪರೀಕ್ಷೆಯಲ್ಲಿ ಭಾಗವಹಿಸಿ.',
      'ಪರೀಕ್ಷೆಯಲ್ಲಿ ಅರ್ಹತೆ ಪಡೆದು ಶಾಲೆಯ ಶಿಫಾರಸು ಪಡೆಯಿರಿ.',
      'ಆದಾಯ ಮತ್ತು ಜಾತಿ ಪುರಾವೆಯೊಂದಿಗೆ NSP ನಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.',
      'ಶಾಲೆ ಮತ್ತು ಇಲಾಖೆಯ ಪರಿಶೀಲನೆ ಪೂರ್ಣಗೊಳಿಸಿ.',
    ],
    tagsEn: 'Class 8 merit',
    tagsKn: '8ನೇ ತರಗತಿ ಸಾಧನ',
  }),
  makeScheme({
    id: 'pm-yasasvi',
    en: 'PM-YASASVI Scholarship',
    kn: 'ಪಿಎಂ-ಯಶಸ್ವಿ ವಿದ್ಯಾರ್ಥಿ ವೇತನ',
    provider: 'Central',
    benefit: 12500,
    benefitEn: '₹12,500 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹12,500',
    deadline: '2027-01-05',
    url: NSP_URL,
    aboutEn: 'Scholarship for OBC / EWS / minority students in Classes 9–12.',
    aboutKn: '9–12ನೇ ತರಗತಿಯ ಒಬಿಸಿ / ಇಡಬ್ಲ್ಯುಎಸ್ / ಅಲ್ಪಸಂಖ್ಯಾತ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.',
    docs: ['income-cert', 'caste-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    criteria: [
      eduIs('school'),
      incomeMax(250000),
      anyOf(
        'pm-yasasvi-category',
        bio('OBC / EWS / minority category', 'ಒಬಿಸಿ / ಇಡಬ್ಲ್ಯುಎಸ್ / ಅಲ್ಪಸಂಖ್ಯಾತ ವರ್ಗ'),
        inCategories(['OBC-1', 'OBC-2A', 'OBC-2B', 'OBC-3A', 'OBC-3B']),
        flag('minority', bio('Minority community', 'ಅಲ್ಪಸಂಖ್ಯಾತ ಸಮುದಾಯ')),
      ),
    ],
    stepsEn: [
      'Check that your class and category are covered by PM-YASASVI.',
      'Register on NSP and choose the PM-YASASVI scheme.',
      'Upload category, income and study certificates.',
      'Complete school-level verification before the deadline.',
    ],
    stepsKn: [
      'ನಿಮ್ಮ ತರಗತಿ ಮತ್ತು ವರ್ಗ PM-YASASVI ವ್ಯಾಪ್ತಿಯಲ್ಲಿದೆಯೆ ಪರಿಶೀಲಿಸಿ.',
      'NSP ನಲ್ಲಿ ನೋಂದಣಿ ಮಾಡಿ PM-YASASVI ಯೋಜನೆ ಆಯ್ಕೆ ಮಾಡಿ.',
      'ವರ್ಗ, ಆದಾಯ ಮತ್ತು ಶಿಕ್ಷಣ ಪ್ರಮಾಣಪತ್ರಗಳನ್ನು ಅಪ್‍ಲೋಡ್ ಮಾಡಿ.',
      'ಗಡುವಿನ ಮೊದಲು ಶಾಲೆಯ ಪರಿಶೀಲನೆ ಪೂರ್ಣಗೊಳಿಸಿ.',
    ],
    tagsEn: 'School students',
    tagsKn: 'ಶಾಲಾ ವಿದ್ಯಾರ್ಥಿಗಳು',
  }),
  makeScheme({
    id: 'inspire-she',
    en: 'INSPIRE SHE Scholarship',
    kn: 'ಇನ್‍ಸ್ಪೈರ್ ಶೀ ವಿದ್ಯಾರ್ಥಿ ವೇತನ',
    provider: 'Central',
    benefit: 100000,
    benefitEn: '₹1,00,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹1,00,000',
    deadline: '2026-11-20',
    url: 'https://inspire.gov.in/',
    aboutEn: 'For girl students pursuing science and engineering at undergraduate level.',
    aboutKn: 'ಪದವಿ ಹಂತದಲ್ಲಿ ವಿಜ್ಞಾನ / ಎಂಜಿನಿಯರಿಂಗ್ ಓದುತ್ತಿರುವ ವಿದ್ಯಾರ್ಥಿನಿಯರಿಗೆ.',
    docs: ['bonafide', 'marksheet', 'bank-passbook', 'aadhaar', 'photo'],
    criteria: [
      genderIs('female'),
      eduMin('ug'),
      streamIn(['science', 'engineering'], bio('Science or engineering stream', 'ವಿಜ್ಞಾನ ಅಥವಾ ಎಂಜಿನಿಯರಿಂಗ್ ವಿಷಯ')),
    ],
    stepsEn: [
      'Confirm your science/engineering admission and institution eligibility.',
      'Register on the INSPIRE portal.',
      'Submit academic details and bank information.',
      'Track selection and renewal on the portal.',
    ],
    stepsKn: [
      'ನಿಮ್ಮ ವಿಜ್ಞಾನ/ಎಂಜಿನಿಯರಿಂಗ್ ಪ್ರವೇಶ ಮತ್ತು ಸಂಸ್ಥೆಯ ಅರ್ಹತೆ ಖಚಿತಪಡಿಸಿ.',
      'INSPIRE ಪೋರ್ಟಲ್‍ನಲ್ಲಿ ನೋಂದಣಿ ಮಾಡಿ.',
      'ಶೈಕ್ಷಣಿಕ ವಿವರಗಳು ಮತ್ತು ಬ್ಯಾಂಕ್ ಮಾಹಿತಿ ಸಲ್ಲಿಸಿ.',
      'ಪೋರ್ಟಲ್‍ನಲ್ಲಿ ಆಯ್ಕೆ ಮತ್ತು ನವೀಕರಣ ಪರಿಶೀಲಿಸಿ.',
    ],
    tagsEn: 'Women in science',
    tagsKn: 'ವಿಜ್ಞಾನದ ವಿದ್ಯಾರ್ಥಿನಿಯರು',
  }),
  makeScheme({
    id: 'begum-hazrat-mahal',
    en: 'Begum Hazrat Mahal National Scholarship',
    kn: 'ಬೇಗಂ ಹಜರತ್ ಮಹಲ್ ರಾಷ್ಟ್ರೀಯ ವಿದ್ಯಾರ್ಥಿ ವೇತನ',
    provider: 'Central',
    benefit: 10000,
    benefitEn: '₹10,000 / year',
    benefitKn: 'ವರ್ಷಕ್ಕೆ ₹10,000',
    deadline: '2027-02-05',
    url: NSP_URL,
    aboutEn: 'For girl students from minority communities in Classes 5–12.',
    aboutKn: 'ಅಲ್ಪಸಂಖ್ಯಾತ ಸಮುದಾಯಗಳ 5–12ನೇ ತರಗತಿಯ ವಿದ್ಯಾರ್ಥಿನಿಯರಿಗೆ.',
    docs: ['minority-cert', 'income-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    criteria: [
      genderIs('female'),
      flag('minority', bio('Minority community', 'ಅಲ್ಪಸಂಖ್ಯಾತ ಸಮುದಾಯ')),
      eduIs('school'),
      incomeMax(200000),
    ],
    stepsEn: [
      'Confirm minority community status and your class eligibility.',
      'Apply on the National Scholarship Portal (NSP).',
      'Upload community, income and study certificates.',
      'Complete school verification and DBT bank validation.',
    ],
    stepsKn: [
      'ಅಲ್ಪಸಂಖ್ಯಾತ ಸ್ಥಿತಿ ಮತ್ತು ತರಗತಿ ಅರ್ಹತೆ ಖಚಿತಪಡಿಸಿ.',
      'ರಾಷ್ಟ್ರೀಯ ವಿದ್ಯಾರ್ಥಿ ವೇತನ ಪೋರ್ಟಲ್ (NSP) ನಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.',
      'ಸಮುದಾಯ, ಆದಾಯ ಮತ್ತು ಶಿಕ್ಷಣ ಪ್ರಮಾಣಪತ್ರಗಳನ್ನು ಅಪ್‍ಲೋಡ್ ಮಾಡಿ.',
      'ಶಾಲೆಯ ಪರಿಶೀಲನೆ ಮತ್ತು ಡಿಬಿಟಿ ಬ್ಯಾಂಕ್ ಮೌಲ್ಯೀಕರಣ ಪೂರ್ಣಗೊಳಿಸಿ.',
    ],
    tagsEn: 'Minority girls',
    tagsKn: 'ಅಲ್ಪಸಂಖ್ಯಾತ ವಿದ್ಯಾರ್ಥಿನಿಯರು',
  }),

  quick({
    id: 'kalike-bhagya', en: 'Kalike Bhagya Yojane', kn: 'ಕಲಿಕೆ ಭಾಗ್ಯ ಯೋಜನೆ', provider: 'State',
    benefit: 12000, benefitEn: '₹12,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹12,000',
    url: SSP_URL, deadline: '2027-02-28',
    criteria: [inCategories(['SC', 'ST']), incomeMax(100000), eduMin('diploma')],
    docs: ['caste-cert', 'income-cert', 'bonafide', 'bank-passbook', 'aadhaar'],
    meta: sspMeta(2017), aboutEn: 'Educational assistance for SC/ST students from low-income families in Karnataka.',
    aboutKn: 'ಕಡಿಮೆ ಆದಾಯದ ಎಸ್‍ಸಿ/ಎಸ್‍ಟಿ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಶೈಕ್ಷಣಿಕ ನೆರವು.', tagsEn: 'SC / ST', tagsKn: 'ಎಸ್‍ಸಿ / ಎಸ್‍ಟಿ',
  }),
  quick({
    id: 'bhagyalakshmi', en: 'Bhagya Lakshmi Scheme', kn: 'ಭಾಗ್ಯಲಕ್ಷ್ಮೀ ಯೋಜನೆ', provider: 'State',
    benefit: 10000, benefitEn: '₹10,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹10,000',
    url: 'https://ssp.postmatric.karnataka.gov.in/', deadline: '2027-03-05',
    criteria: [genderIs('female'), inCategories(['SC', 'ST']), incomeMax(150000), eduMin('school')],
    docs: ['caste-cert', 'income-cert', 'bonafide', 'bank-passbook', 'aadhaar'],
    meta: sspMeta(2018), aboutEn: 'Girl-child education support for SC/ST families in Karnataka.',
    aboutKn: 'ಕರ್ನಾಟಕದ ಎಸ್‍ಸಿ/ಎಸ್‍ಟಿ ಕುಟುಂಬಗಳ ಹುಡುಗಿಯರ ಶಿಕ್ಷಣಕ್ಕೆ ನೆರವು.', tagsEn: 'Girl child', tagsKn: 'ಹುಡುಗಿ',
  }),
  quick({
    id: 'karnataka-ews-fee-waiver', en: 'Karnataka EWS Fee Waiver', kn: 'ಕರ್ನಾಟಕ ಇಡಬ್ಲ್ಯುಎಸ್ ಶುಲ್ಕ ಮನ್ನಾ', provider: 'State',
    benefit: 30000, benefitEn: 'Fee waiver up to ₹30,000', benefitKn: '₹30,000 ವರೆಗೆ ಶುಲ್ಕ ಮನ್ನಾ',
    url: SSP_URL, deadline: '2027-03-20',
    criteria: [inCategories(['General']), incomeMax(100000), eduMin('diploma')],
    docs: ['income-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    meta: metaOf(2019, SSP_DEPT, 'State Scholarship Portal (SSP)', SSP_OVERVIEW),
    aboutEn: 'Fee reimbursement for economically weaker sections in the General category.',
    aboutKn: 'ಜನರಲ್ ವರ್ಗದ ಆರ್ಥಿಕವಾಗಿ ದುರ್ಬಲ ವಿದ್ಯಾರ್ಥಿಗಳ ಶುಲ್ಕ ಮರುಪಾವತಿ.', tagsEn: 'EWS', tagsKn: 'ಇಡಬ್ಲ್ಯುಎಸ್',
  }),
  quick({
    id: 'scst-hostel-freeship', en: 'SC / ST Hostel Freeship', kn: 'ಎಸ್‍ಸಿ / ಎಸ್‍ಟಿ ವಸತಿ ಉಚಿತ ವಿದ್ಯಾರ್ಥಿ ವೇತನ', provider: 'State',
    benefit: 22000, benefitEn: '₹22,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹22,000',
    url: SSP_URL, deadline: '2027-02-20',
    criteria: [inCategories(['SC', 'ST']), incomeMax(250000), eduMin('diploma'),
      flag('hosteller', bio('Hosteller status', 'ವಸತಿ ನಿಲಯದ ಸ್ಥಿತಿ'))],
    docs: [...commonDocs, 'hostel-proof'],
    meta: sspMeta(2012), aboutEn: 'Hostel fee support for SC/ST students living in institutional hostels.',
    aboutKn: 'ಸಂಸ್ಥೆಯ ಹಾಸ್ಟೆಲ್‍ನಲ್ಲಿರುವ ಎಸ್‍ಸಿ/ಎಸ್‍ಟಿ ವಿದ್ಯಾರ್ಥಿಗಳ ಹಾಸ್ಟೆಲ್ ಶುಲ್ಕ ನೆರವು.', tagsEn: 'Hostel', tagsKn: 'ಹಾಸ್ಟೆಲ್',
  }),
  quick({
    id: 'obc-hostel-freeship', en: 'OBC Hostel Freeship', kn: 'ಒಬಿಸಿ ವಸತಿ ಉಚಿತ ವಿದ್ಯಾರ್ಥಿ ವೇತನ', provider: 'State',
    benefit: 20000, benefitEn: '₹20,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹20,000',
    url: SSP_URL, deadline: '2027-02-20',
    criteria: [inCategories(['OBC-1', 'OBC-2A', 'OBC-2B', 'OBC-3A', 'OBC-3B']), incomeMax(150000), eduMin('diploma'),
      flag('hosteller', bio('Hosteller status', 'ವಸತಿ ನಿಲಯದ ಸ್ಥಿತಿ'))],
    docs: [...commonDocs, 'hostel-proof'],
    meta: sspMeta(2012), aboutEn: 'Hostel assistance for OBC students from low-income families.',
    aboutKn: 'ಕಡಿಮೆ ಆದಾಯದ ಒಬಿಸಿ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಹಾಸ್ಟೆಲ್ ನೆರವು.', tagsEn: 'Hostel', tagsKn: 'ಹಾಸ್ಟೆಲ್',
  }),
  quick({
    id: 'minority-hostel-freeship', en: 'Minority Hostel Freeship', kn: 'ಅಲ್ಪಸಂಖ್ಯಾತ ವಸತಿ ಉಚಿತ ವಿದ್ಯಾರ್ಥಿ ವೇತನ', provider: 'State',
    benefit: 20000, benefitEn: '₹20,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹20,000',
    url: 'https://mosc.karnataka.gov.in/', deadline: '2027-02-22',
    criteria: [flag('minority', bio('Minority community', 'ಅಲ್ಪಸಂಖ್ಯಾತ ಸಮುದಾಯ')), incomeMax(200000), eduMin('diploma'),
      flag('hosteller', bio('Hosteller status', 'ವಸತಿ ನಿಲಯದ ಸ್ಥಿತಿ'))],
    docs: [...commonDocs, 'minority-cert', 'hostel-proof'],
    meta: metaOf(2013, 'Minorities Welfare Department, Govt. of Karnataka', 'Karnataka Minority Scholarship Portal',
      'Minority hostel freeship covers hostel and maintenance costs for eligible minority students. Applications are made annually and paid through DBT after institution verification.'),
    aboutEn: 'Hostel support for students from minority communities.', aboutKn: 'ಅಲ್ಪಸಂಖ್ಯಾತ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಹಾಸ್ಟೆಲ್ ನೆರವು.',
    tagsEn: 'Minority', tagsKn: 'ಅಲ್ಪಸಂಖ್ಯಾತ',
  }),
  quick({
    id: 'karnataka-merit-scholarship', en: 'Karnataka Merit Scholarship', kn: 'ಕರ್ನಾಟಕ ಸಾಧನ ವಿದ್ಯಾರ್ಥಿ ವೇತನ', provider: 'State',
    benefit: 15000, benefitEn: '₹15,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹15,000',
    url: SSP_URL, deadline: '2027-01-31',
    criteria: [incomeMax(300000), eduMin('ug')],
    docs: ['income-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    meta: sspMeta(2010), aboutEn: 'Merit scholarship for high-achieving students in Karnataka higher education.',
    aboutKn: 'ಕರ್ನಾಟಕದ ಉನ್ನತ ಶಿಕ್ಷಣದ ಸಾಧಕ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.', tagsEn: 'Merit', tagsKn: 'ಸಾಧನ',
  }),
  quick({
    id: 'karnataka-rural-merit', en: 'Karnataka Rural Merit Scholarship', kn: 'ಕರ್ನಾಟಕ ಗ್ರಾಮೀಣ ಸಾಧನ ವಿದ್ಯಾರ್ಥಿ ವೇತನ', provider: 'State',
    benefit: 10000, benefitEn: '₹10,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹10,000',
    url: SSP_URL, deadline: '2027-01-25',
    criteria: [flag('rural', bio('Rural family', 'ಗ್ರಾಮೀಣ ಕುಟುಂಬ')), incomeMax(200000), eduMin('school')],
    docs: ['residence-cert', 'income-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    meta: sspMeta(2011), aboutEn: 'Recognition scholarship for meritorious students from rural families.',
    aboutKn: 'ಗ್ರಾಮೀಣ ಕುಟುಂಬಗಳ ಸಾಧಕ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಪ್ರೋತ್ಸಾಹ.', tagsEn: 'Rural', tagsKn: 'ಗ್ರಾಮೀಣ',
  }),
  quick({
    id: 'labour-child-education', en: 'KLWB Child Education Assistance', kn: 'ಕೆಎಲ್‍ಡಬ್ಲ್ಯುಬಿ ಮಕ್ಕಳ ಶಿಕ್ಷಣ ನೆರವು', provider: 'State',
    benefit: 18000, benefitEn: '₹18,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹18,000',
    url: 'https://klwb.karnataka.gov.in/', deadline: '2027-02-10',
    criteria: [flag('labourFamily', bio('Parent registered as a labourer', 'ಪೋಷಕರು ಕಾರ್ಮಿಕರಾಗಿ ನೋಂದಣಿಯಾಗಿರಬೇಕು')), incomeMax(250000), eduMin('school')],
    docs: ['labour-card', 'income-cert', 'bonafide', 'bank-passbook', 'aadhaar'],
    meta: metaOf(2009, 'Karnataka Labour Welfare Board', 'KLWB Online Services',
      'The Board provides educational assistance to children of registered labourers. Applications require a valid labour registration and are settled by DBT after board verification.'),
    aboutEn: 'School and college education support for children of registered labourers.',
    aboutKn: 'ನೋಂದಣಿಯಾದ ಕಾರ್ಮಿಕರ ಮಕ್ಕಳ ಶಿಕ್ಷಣ ನೆರವು.', tagsEn: 'Labour family', tagsKn: 'ಕಾರ್ಮಿಕ ಕುಟುಂಬ',
  }),
  quick({
    id: 'raitha-vidya-nidhi-pg', en: 'Raitha Vidya Nidhi — Postgraduate', kn: 'ರೈತ ವಿದ್ಯಾ ನಿಧಿ — ಸ್ನಾತಕೋತ್ತರ', provider: 'State',
    benefit: 60000, benefitEn: '₹60,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹60,000',
    url: 'https://raithavidyanidhi.karnataka.gov.in/', deadline: '2027-02-10',
    criteria: [flag('farmerChild', bio('Child of a farmer family', 'ರೈತ ಕುಟುಂಬದ ಮಗು')),
      flag('rural', bio('Rural family', 'ಗ್ರಾಮೀಣ ಕುಟುಂಬ')), incomeMax(200000), eduMin('pg')],
    docs: ['farmer-cert', 'income-cert', 'bonafide', 'bank-passbook', 'aadhaar'],
    meta: metaOf(2016, 'Department of Agriculture, Govt. of Karnataka', 'Raitha Vidya Nidhi Portal',
      'Postgraduate assistance for children of farmer families. Applications are verified with Raitha records and disbursed by DBT.'),
    aboutEn: 'Postgraduate support for rural farmer families in Karnataka.',
    aboutKn: 'ಕರ್ನಾಟಕದ ಗ್ರಾಮೀಣ ರೈತ ಕುಟುಂಬಗಳಿಗೆ ಸ್ನಾತಕೋತ್ತರ ನೆರವು.', tagsEn: 'Farmer family', tagsKn: 'ರೈತ ಕುಟುಂಬ',
  }),
  quick({
    id: 'karnataka-pwd-hostel', en: 'Karnataka PwD Hostel Support', kn: 'ಕರ್ನಾಟಕ ಅಂಗವಿಕಲ ವಸತಿ ನೆರವು', provider: 'State',
    benefit: 25000, benefitEn: '₹25,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹25,000',
    url: 'https://pwd.karnataka.gov.in/', deadline: '2027-02-25',
    criteria: [flag('pwd', bio('Person with disability (40% or more)', 'ಅಂಗವಿಕಲತೆ (40% ಅಥವಾ ಹೆಚ್ಚು)')),
      incomeMax(500000), eduMin('diploma'), flag('hosteller', bio('Hosteller status', 'ವಸತಿ ನಿಲಯದ ಸ್ಥಿತಿ'))],
    docs: ['disability-cert', 'income-cert', 'bonafide', 'hostel-proof', 'bank-passbook', 'aadhaar'],
    meta: metaOf(2015, 'Department of Empowerment of Persons with Disabilities, Govt. of Karnataka',
      'Karnataka PwD Scholarship Portal', 'Hostel support for persons with disabilities in technical and degree programmes, verified through a disability certificate and paid by DBT.'),
    aboutEn: 'Residential hostel assistance for differently-abled students.',
    aboutKn: 'ಅಂಗವಿಕಲ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ವಸತಿ ನಿಲಯ ನೆರವು.', tagsEn: 'PwD', tagsKn: 'ಅಂಗವಿಕಲ',
  }),
  quick({
    id: 'karnataka-scst-stipend', en: 'SC / ST Student Stipend', kn: 'ಎಸ್‍ಸಿ / ಎಸ್‍ಟಿ ವಿದ್ಯಾರ್ಥಿ ವೇತನ', provider: 'State',
    benefit: 8000, benefitEn: '₹8,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹8,000',
    url: SSP_URL, deadline: '2027-03-18',
    criteria: [inCategories(['SC', 'ST']), incomeMax(250000), eduMin('school')],
    docs: ['caste-cert', 'income-cert', 'bonafide', 'bank-passbook', 'aadhaar'],
    meta: sspMeta(2013), aboutEn: 'Maintenance stipend for SC/ST students in schools and colleges.',
    aboutKn: 'ಶಾಲೆ ಮತ್ತು ಕಾಲೇಜುಗಳ ಎಸ್‍ಸಿ/ಎಸ್‍ಟಿ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ನಿರ್ವಹಣೆ ವೇತನ.', tagsEn: 'SC / ST', tagsKn: 'ಎಸ್‍ಸಿ / ಎಸ್‍ಟಿ',
  }),
  quick({
    id: 'karnataka-obc-stipend', en: 'OBC Student Stipend', kn: 'ಒಬಿಸಿ ವಿದ್ಯಾರ್ಥಿ ವೇತನ', provider: 'State',
    benefit: 7000, benefitEn: '₹7,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹7,000',
    url: SSP_URL, deadline: '2027-03-18',
    criteria: [inCategories(['OBC-1', 'OBC-2A', 'OBC-2B', 'OBC-3A', 'OBC-3B']), incomeMax(150000), eduMin('school')],
    docs: ['caste-cert', 'income-cert', 'bonafide', 'bank-passbook', 'aadhaar'],
    meta: sspMeta(2013), aboutEn: 'Maintenance stipend for OBC students from low-income families.',
    aboutKn: 'ಕಡಿಮೆ ಆದಾಯದ ಒಬಿಸಿ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ನಿರ್ವಹಣೆ ವೇತನ.', tagsEn: 'OBC', tagsKn: 'ಒಬಿಸಿ',
  }),
  quick({
    id: 'karnataka-minority-merit', en: 'Karnataka Minority Merit Scholarship', kn: 'ಕರ್ನಾಟಕ ಅಲ್ಪಸಂಖ್ಯಾತ ಸಾಧನ ವಿದ್ಯಾರ್ಥಿ ವೇತನ', provider: 'State',
    benefit: 12000, benefitEn: '₹12,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹12,000',
    url: 'https://mosc.karnataka.gov.in/', deadline: '2027-03-12',
    criteria: [flag('minority', bio('Minority community', 'ಅಲ್ಪಸಂಖ್ಯಾತ ಸಮುದಾಯ')), incomeMax(250000), eduMin('ug')],
    docs: ['minority-cert', 'income-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    meta: metaOf(2014, 'Minorities Welfare Department, Govt. of Karnataka', 'Karnataka Minority Scholarship Portal',
      'Merit scholarship for minority community students in higher education, processed annually and paid by DBT.'),
    aboutEn: 'Merit-based scholarship for minority community undergraduates.',
    aboutKn: 'ಅಲ್ಪಸಂಖ್ಯಾತ ಪದವಿ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಸಾಧನ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.', tagsEn: 'Minority', tagsKn: 'ಅಲ್ಪಸಂಖ್ಯಾತ',
  }),
  quick({
    id: 'karnataka-girl-education', en: 'Karnataka Girl Education Scholarship', kn: 'ಕರ್ನಾಟಕ ಬಾಲಿಕಾ ಶಿಕ್ಷಣ ವಿದ್ಯಾರ್ಥಿ ವೇತನ', provider: 'State',
    benefit: 9000, benefitEn: '₹9,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹9,000',
    url: SSP_URL, deadline: '2027-03-08',
    criteria: [genderIs('female'), flag('rural', bio('Rural family', 'ಗ್ರಾಮೀಣ ಕುಟುಂಬ')), incomeMax(200000), eduMin('school')],
    docs: ['residence-cert', 'income-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    meta: sspMeta(2018), aboutEn: 'Scholarship encouraging girls’ education in rural Karnataka.',
    aboutKn: 'ಗ್ರಾಮೀಣ ಕರ್ನಾಟಕದ ಹುಡುಗಿಯರ ಶಿಕ್ಷಣಕ್ಕೆ ಪ್ರೋತ್ಸಾಹ.', tagsEn: 'Girl child', tagsKn: 'ಹುಡುಗಿ',
  }),
  quick({
    id: 'nsp-merit-cum-means', en: 'Merit-cum-Means Scholarship (Minority)', kn: 'ಸಾಧನ-ಆದಾಯ ವಿದ್ಯಾರ್ಥಿ ವೇತನ (ಅಲ್ಪಸಂಖ್ಯಾತ)', provider: 'Central',
    benefit: 25000, benefitEn: 'Up to ₹25,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹25,000 ವರೆಗೆ',
    url: NSP_URL, deadline: '2027-03-22',
    criteria: [flag('minority', bio('Minority community', 'ಅಲ್ಪಸಂಖ್ಯಾತ ಸಮುದಾಯ')), incomeMax(250000), eduMin('diploma')],
    docs: ['minority-cert', 'income-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    meta: nspMeta(2014), aboutEn: 'Central merit-cum-means scholarship for minority students in professional courses.',
    aboutKn: 'ಅಲ್ಪಸಂಖ್ಯಾತ ವೃತ್ತಿಪರ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಕೇಂದ್ರ ಸಾಧನ-ಆದಾಯ ವೇತನ.', tagsEn: 'Minority', tagsKn: 'ಅಲ್ಪಸಂಖ್ಯಾತ',
  }),
  quick({
    id: 'nsp-post-matric-pwd', en: 'Post-Matric Scholarship for Persons with Disabilities', kn: 'ಅಂಗವಿಕಲರಿಗೆ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ ವಿದ್ಯಾರ್ಥಿ ವೇತನ', provider: 'Central',
    benefit: 40000, benefitEn: 'Up to ₹40,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹40,000 ವರೆಗೆ',
    url: NSP_URL, deadline: '2027-03-25',
    criteria: [flag('pwd', bio('Person with disability (40% or more)', 'ಅಂಗವಿಕಲತೆ (40% ಅಥವా ಹೆಚ್ಚು)')),
      incomeMax(250000), eduMin('diploma')],
    docs: ['disability-cert', 'income-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    meta: nspMeta(2013), aboutEn: 'Central post-matric support for students with disabilities.',
    aboutKn: 'ಅಂಗವಿಕಲ ಪೋಸ್ಟ್-ಮೆಟ್ರಿಕ್ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಕೇಂದ್ರ ನೆರವು.', tagsEn: 'PwD', tagsKn: 'ಅಂಗವಿಕಲ',
  }),
  quick({
    id: 'ugc-fellowship-scst', en: 'UGC National Fellowship for SC/ST', kn: 'ಯುಜಿಸಿ ಎಸ್‍ಸಿ/ಎಸ್‍ಟಿ ರಾಷ್ಟ್ರೀಯ ಫೆಲೋಶಿಪ್', provider: 'UGC',
    benefit: 310000, benefitEn: '₹3,10,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹3,10,000',
    url: 'https://ugc.gov.in/', deadline: '2027-02-28',
    criteria: [inCategories(['SC', 'ST']), eduMin('pg')],
    docs: ['caste-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    meta: metaOf(2015, 'University Grants Commission (UGC), Govt. of India', 'UGC National Fellowship Portal',
      'UGC fellowships support SC/ST scholars pursuing M.Phil and PhD. Applications are invited annually through the UGC portal and fellowships are paid directly to the scholar’s account.'),
    aboutEn: 'Research fellowship for SC/ST students in M.Phil / PhD programmes.',
    aboutKn: 'ಎಸ್‍ಸಿ/ಎಸ್‍ಟಿ ಸಂಶೋಧಕರಿಗೆ ರಾಷ್ಟ್ರೀಯ ಫೆಲೋಶಿಪ್.', tagsEn: 'Research', tagsKn: 'ಸಂಶೋಧನೆ',
  }),
  quick({
    id: 'ugc-fellowship-obc', en: 'UGC National Fellowship for OBC', kn: 'ಯುಜಿಸಿ ಒಬಿಸಿ ರಾಷ್ಟ್ರೀಯ ಫೆಲೋಶಿಪ್', provider: 'UGC',
    benefit: 310000, benefitEn: '₹3,10,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹3,10,000',
    url: 'https://ugc.gov.in/', deadline: '2027-02-28',
    criteria: [inCategories(['OBC-1', 'OBC-2A', 'OBC-2B', 'OBC-3A', 'OBC-3B']), eduMin('pg')],
    docs: ['caste-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    meta: metaOf(2017, 'University Grants Commission (UGC), Govt. of India', 'UGC National Fellowship Portal',
      'UGC fellowships support OBC scholars in research programmes. Selection is made through an annual national window and payments are made directly to the fellow.'),
    aboutEn: 'Research fellowship for OBC students in M.Phil / PhD programmes.',
    aboutKn: 'ಒಬಿಸಿ ಸಂಶೋಧಕರಿಗೆ ರಾಷ್ಟ್ರೀಯ ಫೆಲೋಶಿಪ್.', tagsEn: 'Research', tagsKn: 'ಸಂಶೋಧನೆ',
  }),
  quick({
    id: 'ugc-jrf', en: 'UGC Junior Research Fellowship', kn: 'ಯುಜಿಸಿ ಕಿರಿಯ ಸಂಶೋಧನಾ ಫೆಲೋಶಿಪ್', provider: 'UGC',
    benefit: 290000, benefitEn: '₹2,90,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹2,90,000',
    url: 'https://ugc.gov.in/', deadline: '2027-01-31',
    criteria: [eduMin('pg')],
    docs: ['bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    meta: metaOf(2010, 'University Grants Commission (UGC), Govt. of India', 'UGC NET / JRF Portal',
      'The Junior Research Fellowship is awarded through the UGC NET examination. Selected candidates receive a monthly fellowship and annual contingency grant during their research.'),
    aboutEn: 'Fellowship for candidates qualifying UGC NET for research.',
    aboutKn: 'ಯುಜಿಸಿ ನೆಟ್ ಅರ್ಹತೆ ಪಡೆದ ಸಂಶೋಧಕರಿಗೆ ಫೆಲೋಶಿಪ್.', tagsEn: 'Research', tagsKn: 'ಸಂಶೋಧನೆ',
  }),
  quick({
    id: 'pmrf', en: 'Prime Minister’s Research Fellowship', kn: 'ಪ್ರಧಾನ ಮಂತ್ರಿ ಸಂಶೋಧನಾ ಫೆಲೋಶಿಪ್', provider: 'Central',
    benefit: 700000, benefitEn: '₹7,00,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹7,00,000',
    url: 'https://www.education.gov.in/', deadline: '2027-03-10',
    criteria: [eduMin('pg'), streamIn(['science', 'engineering'], bio('Science or engineering stream', 'ವಿಜ್ಞಾನ ಅಥವಾ ಎಂಜಿನಿಯರಿಂಗ್'))],
    docs: ['bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    meta: metaOf(2018, 'Ministry of Education, Govt. of India', 'PMRF Portal',
      'PMRF identifies and nurtures research talent in science and engineering. Applications are submitted through the PMRF portal with institute nomination and selected fellows receive a monthly stipend and research grant.'),
    aboutEn: 'Premier research fellowship for doctoral students in science and engineering.',
    aboutKn: 'ವಿಜ್ಞಾನ ಮತ್ತು ಎಂಜಿನಿಯರಿಂಗ್ ಪಿಎಚ್‍ಡಿ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಉನ್ನತ ಫೆಲೋಶಿಪ್.', tagsEn: 'Research', tagsKn: 'ಸಂಶೋಧನೆ',
  }),
  quick({
    id: 'inspire-phd', en: 'INSPIRE Fellowship (PhD)', kn: 'ಇನ್‍ಸ್ಪೈರ್ ಫೆಲೋಶಿಪ್ (ಪಿಎಚ್‍ಡಿ)', provider: 'Central',
    benefit: 180000, benefitEn: '₹1,80,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹1,80,000',
    url: 'https://inspire.gov.in/', deadline: '2027-03-15',
    criteria: [eduMin('pg'), streamIn(['science', 'engineering'], bio('Science or engineering stream', 'ವಿಜ್ಞಾನ ಅಥವಾ ಎಂಜಿನಿಯರಿಂಗ್'))],
    docs: ['bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    meta: metaOf(2009, 'Department of Science and Technology, Govt. of India', 'INSPIRE Portal',
      'INSPIRE Fellowship supports PhD scholars in science and technology. Applications are made online with a research proposal and are renewed annually based on progress reports.'),
    aboutEn: 'Doctoral fellowship for science and technology scholars.',
    aboutKn: 'ವಿಜ್ಞಾನ ಮತ್ತು ತಂತ್ರಜ್ಞಾನ ಪಿಎಚ್‍ಡಿ ವಿದ್ಯಾರ್ಥಿಗಳ ಫೆಲೋಶಿಪ್.', tagsEn: 'Research', tagsKn: 'ಸಂಶೋಧನೆ',
  }),
  quick({
    id: 'nsp-central-sector-pg', en: 'Central Sector Scholarship — Postgraduate', kn: 'ಕೇಂದ್ರ ಕ್ಷೇತ್ರ ವಿದ್ಯಾರ್ಥಿ ವೇತನ — ಸ್ನಾತಕೋತ್ತರ', provider: 'Central',
    benefit: 25000, benefitEn: '₹25,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹25,000',
    url: NSP_URL, deadline: '2027-02-18',
    criteria: [incomeMax(250000), eduMin('pg')],
    docs: ['income-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    meta: nspMeta(2013), aboutEn: 'Merit-cum-means scholarship continuing into postgraduate study.',
    aboutKn: 'ಸ್ನಾತಕೋತ್ತರ ಹಂತದ ಸಾಧನ-ಆದಾಯ ವಿದ್ಯಾರ್ಥಿ ವೇತನ.', tagsEn: 'Merit', tagsKn: 'ಸಾಧನ',
  }),
  quick({
    id: 'ugc-fellowship-pwd', en: 'National Fellowship for Persons with Disabilities', kn: 'ಅಂಗವಿಕಲರಿಗೆ ರಾಷ್ಟ್ರೀಯ ಫೆಲೋಶಿಪ್', provider: 'UGC',
    benefit: 310000, benefitEn: '₹3,10,000 / year', benefitKn: 'ವರ್ಷಕ್ಕೆ ₹3,10,000',
    url: 'https://ugc.gov.in/', deadline: '2027-03-01',
    criteria: [flag('pwd', bio('Person with disability (40% or more)', 'ಅಂಗವಿಕಲತೆ (40% ಅಥವಾ ಹೆಚ್ಚು)')), eduMin('pg')],
    docs: ['disability-cert', 'bonafide', 'marksheet', 'bank-passbook', 'aadhaar'],
    meta: metaOf(2017, 'University Grants Commission (UGC), Govt. of India', 'UGC National Fellowship Portal',
      'This fellowship supports persons with disabilities pursuing M.Phil and PhD. Selection through a national window and annual renewal based on progress.'),
    aboutEn: 'Research fellowship for persons with disabilities.',
    aboutKn: 'ಅಂಗವಿಕಲ ಸಂಶೋಧಕರಿಗೆ ರಾಷ್ಟ್ರೀಯ ಫೆಲೋಶಿಪ್.', tagsEn: 'PwD', tagsKn: 'ಅಂಗವಿಕಲ',
  }),
];

export const SCHEME_COUNT = SCHEMES.length;
