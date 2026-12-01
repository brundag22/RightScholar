import type { Lang } from '../types';

export interface Strings {
  navDiscover: string;
  navSchemes: string;
  navChecklist: string;
  navHelpdesk: string;
  navigation: string;
  sidebarNote: string;
  close: string;
  theme: string;
  language: string;
  heroKicker: string;
  heroTitle: string;
  heroAccent: string;
  heroSubtitle: string;
  chatTab: string;
  filterTab: string;
  chatPlaceholder: string;
  send: string;
  followUpHint: string;
  quickFilterTitle: string;
  income: string;
  category: string;
  education: string;
  gender: string;
  stream: string;
  moreDetails: string;
  results: string;
  matchedCount: string;
  maxBenefit: string;
  sortBy: string;
  highestBenefit: string;
  closingSoon: string;
  eligible: string;
  nearMiss: string;
  noEligible: string;
  noNearMiss: string;
  whyQualify: string;
  addToChecklist: string;
  added: string;
  viewFullDetails: string;
  viewSteps: string;
  missingOne: string;
  needsVerification: string;
  open: string;
  closingSoonPill: string;
  closed: string;
  state: string;
  central: string;
  aidte: string;
  checklistTitle: string;
  checklistSubtitle: string;
  readiness: string;
  print: string;
  noSchemesSelected: string;
  refineProfile: string;
  onDeviceNote: string;
  openDirectory: string;
  directoryIntro: string;
  searchSchemes: string;
  provider: string;
  noSchemesFound: string;
  schemeNotFound: string;
  backToDirectory: string;
  yearLaunched: string;
  lastVerified: string;
  officialPortal: string;
  verifiedLinkNote: string;
  applyOfficial: string;
  tabOverview: string;
  tabEligibility: string;
  tabDocuments: string;
  tabRenewal: string;
  portalName: string;
  benefitBreakdown: string;
  deadline: string;
  eligibilityRules: string;
  currentlyEligible: string;
  currentlyNearMiss: string;
  requiredDocuments: string;
  applicationSteps: string;
  renewalRules: string;
  rejectionReasons: string;
  askAboutScheme: string;
  askAboutSchemeHint: string;
  sampleQuestion1: string;
  sampleQuestion2: string;
  sampleQuestion3: string;
  askPlaceholder: string;
  askAnything: string;
  structuredAnswerNote: string;
  helpdeskIntro: string;
  semanticReady: string;
  semanticLoading: string;
  semanticFallback: string;
  instantFallback: string;
  guides: string;
  footerVerified: string;
  attribution: string;
}

export const STRINGS: Record<Lang, Strings> = {
  en: {
    navDiscover: 'Discover',
    navSchemes: 'All Schemes',
    navChecklist: 'Document Checklist',
    navHelpdesk: 'Portal Helpdesk',
    navigation: 'Navigation',
    sidebarNote: 'Academic prototype · Curated government portal data · Rules-based eligibility',
    close: 'Close',
    theme: 'Toggle theme',
    language: 'Language',
    heroKicker: 'Karnataka & Central Government scholarship directory',
    heroTitle: 'Find the schemes you qualify for',
    heroAccent: 'with explainable rules.',
    heroSubtitle:
      'State your education, category and family income once. RightScholar checks every curated scheme with deterministic rules and shows exactly why you qualify — entirely in your browser.',
    chatTab: 'AI Eligibility Advisor',
    filterTab: 'Quick Filter',
    chatPlaceholder: 'I am a B.E. undergraduate, OBC 2A, annual family income 1.2 lakh...',
    send: 'Send',
    followUpHint: 'One question:',
    quickFilterTitle: 'Build a profile with structured filters',
    income: 'Annual family income',
    category: 'Category',
    education: 'Education level',
    gender: 'Gender',
    stream: 'Course stream',
    moreDetails: 'Additional conditions',
    results: 'Matched schemes',
    matchedCount: 'schemes matched',
    maxBenefit: 'Estimated maximum benefit',
    sortBy: 'Sort by',
    highestBenefit: 'Highest benefit',
    closingSoon: 'Closing soon',
    eligible: 'Eligible schemes',
    nearMiss: 'Near-miss schemes',
    noEligible: 'Add your income, category and education level to see full matches.',
    noNearMiss: 'No near-miss schemes for this profile.',
    whyQualify: 'Why you qualify',
    addToChecklist: 'Add to checklist',
    added: 'In checklist',
    viewFullDetails: 'View Full Details',
    viewSteps: 'View details',
    missingOne: 'One criterion to check',
    needsVerification: 'Verify this to qualify',
    open: 'OPEN',
    closingSoonPill: 'CLOSING SOON',
    closed: 'CLOSED',
    state: 'State',
    central: 'Central',
    aidte: 'AICTE',
    checklistTitle: 'Document Checklist',
    checklistSubtitle: 'Deduplicated across all schemes you saved, grouped by issuing office.',
    readiness: 'Readiness',
    print: 'Print / Save as PDF',
    noSchemesSelected: 'No schemes selected yet. Add schemes from the directory or your results.',
    refineProfile: 'Refine profile with filters',
    onDeviceNote: 'Rules run locally. No profile data is transmitted.',
    openDirectory: 'Open the full scheme directory',
    directoryIntro: 'Search 47 curated Karnataka State, Central, AICTE and UGC schemes.',
    searchSchemes: 'Search by scheme, department or portal',
    provider: 'Provider',
    noSchemesFound: 'No schemes match this search.',
    schemeNotFound: 'Scheme not found',
    backToDirectory: 'Back to all schemes',
    yearLaunched: 'Year launched',
    lastVerified: 'Last verified',
    officialPortal: 'Official portal — verified government domain',
    verifiedLinkNote: 'Open the verified .gov.in / .nic.in site. Verify the domain before entering personal data.',
    applyOfficial: 'Apply on Official Verified Site',
    tabOverview: 'Overview & Portal Info',
    tabEligibility: 'Eligibility Rules',
    tabDocuments: 'Documents & Steps',
    tabRenewal: 'Renewal & Rejection Prevention',
    portalName: 'Portal name',
    benefitBreakdown: 'Benefit',
    deadline: 'Application deadline',
    eligibilityRules: 'Exact eligibility rules',
    currentlyEligible: 'Your current profile satisfies every rule for this scheme.',
    currentlyNearMiss: 'Your current profile does not satisfy every rule yet.',
    requiredDocuments: 'Required documents',
    applicationSteps: 'Application steps',
    renewalRules: 'Renewal rules',
    rejectionReasons: 'Common rejection reasons',
    askAboutScheme: 'Ask about this scheme',
    askAboutSchemeHint: 'Answers are generated from this scheme’s structured fields.',
    sampleQuestion1: 'Am I eligible if I stay in a private PG?',
    sampleQuestion2: 'What documents do I need?',
    sampleQuestion3: 'How do I renew?',
    askPlaceholder: 'Type your question about this scheme',
    askAnything: 'Ask a portal question',
    structuredAnswerNote: 'Answers are derived from curated structured data, not a language model.',
    helpdeskIntro: 'Step-by-step guides for Aadhaar seeding, e-KYC, certificates, RD numbers and more.',
    semanticReady: 'Semantic model ready',
    semanticLoading: 'Warming local semantic model',
    semanticFallback: 'Using instant on-device search',
    instantFallback: 'Instant on-device answer',
    guides: 'Portal guides',
    footerVerified: 'Scheme records last verified 20 November 2026 · Confirm on the official portal before applying.',
    attribution: 'RightScholar · Academic prototype · Explainable, deterministic and private by design.',
  },
  kn: {
    navDiscover: 'ಪರಿಶೀಲಿಸಿ',
    navSchemes: 'ಎಲ್ಲ ಯೋಜನೆಗಳು',
    navChecklist: 'ದಾಖಲೆಗಳ ಪಟ್ಟಿ',
    navHelpdesk: 'ಪೋರ್ಟಲ್ ಸಹಾಯಕ',
    navigation: 'ಸಂಚರಣೆ',
    sidebarNote: 'ಶೈಕ್ಷಣಿಕ ಪ್ರೋಟೋಟೈಪ್ · ಸಂಗ್ರಹಿಸಿದ ಸರ್ಕಾರಿ ಡೇಟಾ · ನಿಯಮಾಧಾರಿತ ಅರ್ಹತೆ',
    close: 'ಮುಚ್ಚಿ',
    theme: 'ಥೀಮ್ ಬದಲಾಯಿಸಿ',
    language: 'ಭಾಷೆ',
    heroKicker: 'ಕರ್ನಾಟಕ ಮತ್ತು ಕೇಂದ್ರ ಸರ್ಕಾರಿ ವಿದ್ಯಾರ್ಥಿ ವೇತನ ಡೈರೆಕ್ಟರಿ',
    heroTitle: 'ನಿಮಗೆ ಅರ್ಹತೆಯಿರುವ ಯೋಜನೆಗಳು',
    heroAccent: 'ವಿವರಣಾತ್ಮಕ ನಿಯಮಗಳೊಂದಿಗೆ.',
    heroSubtitle:
      'ನಿಮ್ಮ ಶಿಕ್ಷಣ, ವರ್ಗ ಮತ್ತು ಕುಟುಂಬದ ಆದಾಯವನ್ನು ಒಮ್ಮೆ ನಮೂದಿಸಿ. ಪ್ರತಿ ಯೋಜನೆಯನ್ನು ನಿಯಮಾಧಾರಿತ ತರ್ಕದಿಂದ ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ — ನಿಮ್ಮ ಬ್ರೌಸರ್‍ನಲ್ಲೇ.',
    chatTab: 'ಎಐ ಅರ್ಹತಾ ಸಲಹೆಗಾರ',
    filterTab: 'ವೇಗದ ಫಿಲ್ಟರ್',
    chatPlaceholder: 'ನಾನು B.E. ಪದವಿ ವಿದ್ಯಾರ್ಥಿ, ಒಬಿಸಿ 2A, ವಾರ್ಷಿಕ ಆದಾಯ 1.2 ಲಕ್ಷ...',
    send: 'ಕಳುಹಿಸಿ',
    followUpHint: 'ಒಂದು ಪ್ರಶ್ನೆ:',
    quickFilterTitle: 'ರಚನಾತ್ಮಕ ಫಿಲ್ಟರ್‍ಗಳಿಂದ ಪ್ರೊಫೈಲ್ ರಚಿಸಿ',
    income: 'ವಾರ್ಷಿಕ ಕುಟುಂಬ ಆದಾಯ',
    category: 'ವರ್ಗ',
    education: 'ಶಿಕ್ಷಣ ಹಂತ',
    gender: 'ಲಿಂಗ',
    stream: 'ಕೋರ್ಸ್ ವಿಷಯ',
    moreDetails: 'ಹೆಚ್ಚಿನ ಷರತ್ತುಗಳು',
    results: 'ಹೊಂದುವ ಯೋಜನೆಗಳು',
    matchedCount: 'ಯೋಜನೆಗಳು ಹೊಂದಾಣಿಕೆ',
    maxBenefit: 'ಅಂದಾಜು ಗರಿಷ್ಠ ಪ್ರಯೋಜನ',
    sortBy: 'ವಿಂಗಡಿಸಿ',
    highestBenefit: 'ಹೆಚ್ಚಿನ ಪ್ರಯೋಜನ',
    closingSoon: 'ಶೀಘ್ರ ಮುಕ್ತಾಯ',
    eligible: 'ಅರ್ಹ ಯೋಜನೆಗಳು',
    nearMiss: 'ಸ್ವಲ್ಪ ದೂರದ ಯೋಜನೆಗಳು',
    noEligible: 'ಸಂಪೂರ್ಣ ಫಲಿತಾಂಶಕ್ಕಾಗಿ ಆದಾಯ, ವರ್ಗ ಮತ್ತು ಶಿಕ್ಷಣ ನಮೂದಿಸಿ.',
    noNearMiss: 'ಈ ಪ್ರೊಫೈಲ್‍ಗೆ ಸ್ವಲ್ಪ ದೂರದ ಯೋಜನೆಗಳಿಲ್ಲ.',
    whyQualify: 'ಏಕೆ ಅರ್ಹರು',
    addToChecklist: 'ಪಟ್ಟಿಗೆ ಸೇರಿಸಿ',
    added: 'ಪಟ್ಟಿಯಲ್ಲಿದೆ',
    viewFullDetails: 'ಸಂಪೂರ್ಣ ವಿವರಗಳು',
    viewSteps: 'ವಿವರಗಳು',
    missingOne: 'ಪರಿಶೀಲಿಸಬೇಕಾದ ಷರತ್ತು',
    needsVerification: 'ಅರ್ಹತೆಗಾಗಿ ಇದನ್ನು ದೃಢೀಕರಿಸಿ',
    open: 'ಮುಕ್ತ',
    closingSoonPill: 'ಶೀಘ್ರ ಮುಕ್ತಾಯ',
    closed: 'ಮುಚ್ಚಲಾಗಿದೆ',
    state: 'ರಾಜ್ಯ',
    central: 'ಕೇಂದ್ರ',
    aidte: 'ಎಐಸಿಟಿಇ',
    checklistTitle: 'ದಾಖಲೆಗಳ ಪಟ್ಟಿ',
    checklistSubtitle: 'ನೀವು ಉಳಿಸಿದ ಯೋಜನೆಗಳಿಂದ ನಕಲುಗಳಿಲ್ಲದೆ, ಕಚೇರಿವಾರು.',
    readiness: 'ಸಿದ್ಧತೆ',
    print: 'ಮುದ್ರಿಸಿ / PDF',
    noSchemesSelected: 'ಇನ್ನೂ ಯೋಜನೆಗಳನ್ನು ಆಯ್ಕೆ ಮಾಡಿಲ್ಲ.',
    refineProfile: 'ಫಿಲ್ಟರ್‍ಗಳಿಂದ ಪ್ರೊಫೈಲ್ ಸುಧಾರಿಸಿ',
    onDeviceNote: 'ನಿಯಮಗಳು ಸ್ಥಳೀಯವಾಗಿ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತವೆ. ಯಾವುದೇ ಡೇಟಾ ಕಳುಹಿಸಲಾಗುವುದಿಲ್ಲ.',
    openDirectory: 'ಸಂಪೂರ್ಣ ಯೋಜನಾ ಪಟ್ಟಿ',
    directoryIntro: '47 ಕರ್ನಾಟಕ, ಕೇಂದ್ರ, ಎಐಸಿಟಿಇ ಮತ್ತು ಯುಜಿಸಿ ಯೋಜನೆಗಳು.',
    searchSchemes: 'ಯೋಜನೆ, ಇಲಾಖೆ ಅಥವಾ ಪೋರ್ಟಲ್ ಹುಡುಕಿ',
    provider: 'ಸಂಸ್ಥೆ',
    noSchemesFound: 'ಈ ಹುಡುಕಾಟಕ್ಕೆ ಯಾವುದೇ ಯೋಜನೆ ಇಲ್ಲ.',
    schemeNotFound: 'ಯೋಜನೆ ಕಂಡುಬಂದಿಲ್ಲ',
    backToDirectory: 'ಎಲ್ಲ ಯೋಜನೆಗಳಿಗೆ ಹಿಂದೆ',
    yearLaunched: 'ಪ್ರಾರಂಭಿಸಿದ ವರ್ಷ',
    lastVerified: 'ಕೊನೆಯ ಪರಿಶೀಲನೆ',
    officialPortal: 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್ — ಪರಿಶೀಲಿಸಿದ ಸರ್ಕಾರಿ ಡೊಮೈನ್',
    verifiedLinkNote: 'ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ ನಮೂದಿಸುವ ಮೊದಲು .gov.in / .nic.in ಡೊಮೈನ್ ಪರಿಶೀಲಿಸಿ.',
    applyOfficial: 'ಅಧಿಕೃತ ಪರಿಶೀಲಿಸಿದ ಸೈಟ್‍ನಲ್ಲಿ ಅರ್ಜಿ',
    tabOverview: 'ಅವಲೋಕನ ಮತ್ತು ಪೋರ್ಟಲ್',
    tabEligibility: 'ಅರ್ಹತಾ ನಿಯಮಗಳು',
    tabDocuments: 'ದಾಖಲೆಗಳು ಮತ್ತು ಹಂತಗಳು',
    tabRenewal: 'ನವೀಕರಣ ಮತ್ತು ತಿರಸ್ಕಾರ ತಡೆಗಟ್ಟುವಿಕೆ',
    portalName: 'ಪೋರ್ಟಲ್ ಹೆಸರು',
    benefitBreakdown: 'ಪ್ರಯೋಜನ',
    deadline: 'ಅರ್ಜಿ ಗಡುವು',
    eligibilityRules: 'ನಿಖರ ಅರ್ಹತಾ ನಿಯಮಗಳು',
    currentlyEligible: 'ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಪ್ರೊಫೈಲ್ ಎಲ್ಲ ನಿಯಮಗಳನ್ನು ಪೂರೈಸುತ್ತದೆ.',
    currentlyNearMiss: 'ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಪ್ರೊಫೈಲ್ ಎಲ್ಲ ನಿಯಮಗಳನ್ನು ಇನ್ನೂ ಪೂರೈಸಿಲ್ಲ.',
    requiredDocuments: 'ಅಗತ್ಯ ದಾಖಲೆಗಳು',
    applicationSteps: 'ಅರ್ಜಿ ಹಂತಗಳು',
    renewalRules: 'ನವೀಕರಣ ನಿಯಮಗಳು',
    rejectionReasons: 'ಸಾಮಾನ್ಯ ತಿರಸ್ಕಾರ ಕಾರಣಗಳು',
    askAboutScheme: 'ಈ ಯೋಜನೆಯ ಬಗ್ಗೆ ಕೇಳಿ',
    askAboutSchemeHint: 'ಉತ್ತರಗಳು ಈ ಯೋಜನೆಯ ರಚನಾತ್ಮಕ ಡೇಟಾದಿಂದ ರಚಿಸಲಾಗುತ್ತವೆ.',
    sampleQuestion1: 'ಖಾಸಗಿ PG ನಲ್ಲಿ ಇದ್ದರೆ ಅರ್ಹತೆ ಇದೆಯೇ?',
    sampleQuestion2: 'ಯಾವ ದಾಖಲೆಗಳು ಬೇಕು?',
    sampleQuestion3: 'ನವೀಕರಣ ಹೇಗೆ?',
    askPlaceholder: 'ಈ ಯೋಜನೆಯ ಬಗ್ಗೆ ಪ್ರಶ್ನೆ ಬರೆಯಿರಿ',
    askAnything: 'ಪೋರ್ಟಲ್ ಪ್ರಶ್ನೆ ಕೇಳಿ',
    structuredAnswerNote: 'ಉತ್ತರಗಳು ಸಂಗ್ರಹಿಸಿದ ರಚನಾತ್ಮಕ ಡೇಟಾದಿಂದ ಬರುತ್ತವೆ, ಭಾಷಾ ಮಾದರಿಯಿಂದಲ್ಲ.',
    helpdeskIntro: 'ಆಧಾರ್ ಜೋಡಣೆ, ಇ-ಕೆವೈಸಿ, ಪ್ರಮಾಣಪತ್ರಗಳು ಮತ್ತು ಆರ್‍ಡಿ ಸಂಖ್ಯೆಗಾಗಿ ಹಂತ-ಹಂತದ ಮಾರ್ಗದರ್ಶಿಗಳು.',
    semanticReady: 'ಶಬ್ದಾರ್ಥ ಮಾದರಿ ಸಿದ್ಧ',
    semanticLoading: 'ಸ್ಥಳೀಯ ಶಬ್ದಾರ್ಥ ಮಾದರಿ ಸಿದ್ಧವಾಗುತ್ತಿದೆ',
    semanticFallback: 'ತಕ್ಷಣದ ಸಾಧನ-ಹುಡುಕಾಟ ಬಳಸಲಾಗುತ್ತಿದೆ',
    instantFallback: 'ತಕ್ಷಣದ ಸಾಧನ-ಉತ್ತರ',
    guides: 'ಪೋರ್ಟಲ್ ಮಾರ್ಗದರ್ಶಿಗಳು',
    footerVerified: 'ಯೋಜನಾ ದಾಖಲೆಗಳನ್ನು 20 ನವೆಂಬರ್ 2026 ರಂದು ಪರಿಶೀಲಿಸಲಾಯಿತು · ಅರ್ಜಿಯ ಮೊದಲು ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ಖಚಿತಪಡಿಸಿ.',
    attribution: 'RightScholar · ಶೈಕ್ಷಣಿಕ ಪ್ರೋಟೋಟೈಪ್ · ವಿವರಣಾತ್ಮಕ, ನಿಯಮಾಧಾರಿತ ಮತ್ತು ಖಾಸಗಿ.',
  },
};
