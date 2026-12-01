import type { Lang } from '../types';

export interface Strings {
  navDiscover: string;
  navSchemes: string;
  navChecklist: string;
  verifiedSchemes: string;
  checklist: string;
  theme: string;
  language: string;
  heroKicker: string;
  heroTitle: string;
  heroAccent: string;
  heroSubtitle: string;
  tryPersona: string;
  chatTab: string;
  filterTab: string;
  chatPlaceholder: string;
  send: string;
  assistantIntro: string;
  extractedProfile: string;
  tapToEdit: string;
  remove: string;
  quickFilterTitle: string;
  income: string;
  category: string;
  education: string;
  gender: string;
  stream: string;
  moreDetails: string;
  results: string;
  eligible: string;
  nearMiss: string;
  matchedCount: string;
  maxBenefit: string;
  sortBy: string;
  highestBenefit: string;
  closingSoon: string;
  noEligible: string;
  noNearMiss: string;
  whyQualify: string;
  addToChecklist: string;
  added: string;
  viewSteps: string;
  missingOne: string;
  needsVerification: string;
  open: string;
  closingSoonPill: string;
  closed: string;
  state: string;
  central: string;
  aidte: string;
  stepsToApply: string;
  officialPortal: string;
  requiredDocs: string;
  close: string;
  checklistTitle: string;
  checklistSubtitle: string;
  readiness: string;
  print: string;
  noSchemesSelected: string;
  helpdesk: string;
  helpdeskSubtitle: string;
  askAnything: string;
  askPlaceholder: string;
  instantFallback: string;
  semanticReady: string;
  semanticLoading: string;
  semanticFallback: string;
  quickQuestions: string;
  verifiedLink: string;
  footerVerified: string;
  privacy: string;
  attribution: string;
  emptyProfile: string;
  followUpHint: string;
  applyNow: string;
}

export const STRINGS: Record<Lang, Strings> = {
  en: {
    navDiscover: 'Discover',
    navSchemes: 'Schemes',
    navChecklist: 'Checklist',
    verifiedSchemes: '22+ Verified Schemes',
    checklist: 'Checklist',
    theme: 'Toggle theme',
    language: 'Language',
    heroKicker: 'Civic tech, built for students',
    heroTitle: 'Every scheme you deserve,',
    heroAccent: 'found in one place.',
    heroSubtitle:
      'Describe yourself once. RightScholar checks 23 real Karnataka and Central schemes against deterministic rules — privately, on your device.',
    tryPersona: 'Try a demo profile',
    chatTab: 'Chat with RightScholar',
    filterTab: 'Quick visual filter',
    chatPlaceholder: 'e.g. I am a 2nd year B.E. girl from a farmer family, ₹1.2L income, OBC 2A...',
    send: 'Send',
    assistantIntro:
      'Hi! Tell me about yourself in English, ಕನ್ನಡ or Kanglish. I will pull out your details and check every scheme instantly.',
    extractedProfile: 'Your profile',
    tapToEdit: 'Tap a chip to edit in the visual filter',
    remove: 'Remove',
    quickFilterTitle: 'Build your profile visually',
    income: 'Annual family income',
    category: 'Category',
    education: 'Education level',
    gender: 'Gender',
    stream: 'Stream',
    moreDetails: 'More about you',
    results: 'Your matched schemes',
    eligible: 'Eligible schemes',
    nearMiss: 'Near-miss schemes',
    matchedCount: 'schemes matched',
    maxBenefit: 'Estimated max benefit',
    sortBy: 'Sort by',
    highestBenefit: 'Highest benefit',
    closingSoon: 'Closing soon',
    noEligible: 'Add the missing details above to see your full matches.',
    noNearMiss: 'No near misses — you either match fully or need more than one criterion.',
    whyQualify: 'Why you qualify',
    addToChecklist: 'Add to checklist',
    added: 'In checklist',
    viewSteps: 'View steps & apply',
    missingOne: 'One thing to check',
    needsVerification: 'Verify this to qualify',
    open: 'OPEN',
    closingSoonPill: 'CLOSING SOON',
    closed: 'CLOSED',
    state: 'State',
    central: 'Central',
    aidte: 'AICTE',
    stepsToApply: 'Steps to apply',
    officialPortal: 'Official portal',
    requiredDocs: 'Documents usually required',
    close: 'Close',
    checklistTitle: 'Your document checklist',
    checklistSubtitle: 'Merged across every scheme you saved — no duplicates.',
    readiness: 'Readiness',
    print: 'Print / Save as PDF',
    noSchemesSelected: 'No schemes selected yet. Add schemes from the results above to build your checklist.',
    helpdesk: 'RightScholar Helpdesk',
    helpdeskSubtitle: 'Portal questions, answered privately',
    askAnything: 'Ask a portal question',
    askPlaceholder: 'How to check Aadhaar-bank seeding?',
    instantFallback: 'Instant answer · on-device search',
    semanticReady: 'Semantic model ready',
    semanticLoading: 'Warming semantic model…',
    semanticFallback: 'Using instant on-device search',
    quickQuestions: 'Common questions',
    verifiedLink: 'Verified official link',
    footerVerified: 'Scheme data last verified 20 Nov 2026',
    privacy: '100% On-Device · Zero Data Sent to Servers',
    attribution: 'An academic prototype by brundag22 · Rules-based, explainable, private.',
    emptyProfile: 'Your extracted details will appear here as chips.',
    followUpHint: 'One quick question:',
    applyNow: 'Apply on official portal',
  },
  kn: {
    navDiscover: 'ಪರಿಶೀಲಿಸಿ',
    navSchemes: 'ಯೋಜನೆಗಳು',
    navChecklist: 'ದಾಖಲೆಗಳು',
    verifiedSchemes: '22+ ಪರಿಶೀಲಿಸಿದ ಯೋಜನೆಗಳು',
    checklist: 'ಪಟ್ಟಿ',
    theme: 'ಥೀಮ್ ಬದಲಾಯಿಸಿ',
    language: 'ಭಾಷೆ',
    heroKicker: 'ವಿದ್ಯಾರ್ಥಿಗಳಿಗಾಗಿ ನಾಗರಿಕ ತಂತ್ರಜ್ಞಾನ',
    heroTitle: 'ನಿಮಗೆ ಸಿಗಬೇಕಾದ ಪ್ರತಿಯೊಂದು ಯೋಜನೆ,',
    heroAccent: 'ಒಂದೇ ಕಡೆ.',
    heroSubtitle:
      'ಒಮ್ಮೆ ನಿಮ್ಮ ಬಗ್ಗೆ ಹೇಳಿ. 23 ನಿಜವಾದ ಕರ್ನಾಟಕ ಮತ್ತು ಕೇಂದ್ರ ಯೋಜನೆಗಳನ್ನು ನಿಯಮಾಧಾರಿತ ತರ್ಕದಿಂದ ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ — ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ.',
    tryPersona: 'ಡೆಮೊ ಪ್ರೊಫೈಲ್ ಪ್ರಯತ್ನಿಸಿ',
    chatTab: 'RightScholar ಜೊತೆ ಚಾಟ್',
    filterTab: 'ವೇಗದ ಫಿಲ್ಟರ್',
    chatPlaceholder: 'ಉದಾ: ನಾನು ರೈತ ಕುಟುಂಬದ 2ನೇ ವರ್ಷ B.E. ವಿದ್ಯಾರ್ಥಿನಿ, ₹1.2L ಆದಾಯ, ಒಬಿಸಿ 2A...',
    send: 'ಕಳುಹಿಸಿ',
    assistantIntro:
      'ನಮಸ್ಕಾರ! ಇಂಗ್ಲಿಷ್, ಕನ್ನಡ ಅಥವಾ ಕಂಗ್ಲಿಷ್‍ನಲ್ಲಿ ನಿಮ್ಮ ಬಗ್ಗೆ ಹೇಳಿ. ನಾನು ವಿವರಗಳನ್ನು ಹೊರತೆಗೆದು ಎಲ್ಲ ಯೋಜನೆಗಳನ್ನು ತಕ್ಷಣ ಪರಿಶೀಲಿಸುತ್ತೇನೆ.',
    extractedProfile: 'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್',
    tapToEdit: 'ಸಂಪಾದಿಸಲು ಚಿಪ್‍ಅನ್ನು ಒತ್ತಿರಿ',
    remove: 'ತೆಗೆಯಿರಿ',
    quickFilterTitle: 'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ದೃಷ್ಟಿಗೋಚರವಾಗಿ ರಚಿಸಿ',
    income: 'ವಾರ್ಷಿಕ ಕುಟುಂಬ ಆದಾಯ',
    category: 'ವರ್ಗ',
    education: 'ಶಿಕ್ಷಣ ಹಂತ',
    gender: 'ಲಿಂಗ',
    stream: 'ವಿಷಯ',
    moreDetails: 'ನಿಮ್ಮ ಬಗ್ಗೆ ಇನ್ನಷ್ಟು',
    results: 'ನಿಮಗೆ ಹೊಂದುವ ಯೋಜನೆಗಳು',
    eligible: 'ಅರ್ಹ ಯೋಜನೆಗಳು',
    nearMiss: 'ಸ್ವಲ್ಪ ದೂರದ ಯೋಜನೆಗಳು',
    matchedCount: 'ಯೋಜನೆಗಳು ಹೊಂದಾಣಿಕೆ',
    maxBenefit: 'ಅಂದಾಜು ಗರಿಷ್ಠ ಪ್ರಯೋಜನ',
    sortBy: 'ವಿಂಗಡಿಸಿ',
    highestBenefit: 'ಹೆಚ್ಚಿನ ಪ್ರಯೋಜನ',
    closingSoon: 'ಶೀಘ್ರ ಮುಕ್ತಾಯ',
    noEligible: 'ಸಂಪೂರ್ಣ ಫಲಿತಾಂಶಕ್ಕಾಗಿ ಮೇಲಿನ ವಿವರಗಳನ್ನು ಸೇರಿಸಿ.',
    noNearMiss: 'ಯಾವುದೇ ಸ್ವಲ್ಪ ದೂರದ ಯೋಜನೆ ಇಲ್ಲ.',
    whyQualify: 'ಏಕೆ ಅರ್ಹರು',
    addToChecklist: 'ಪಟ್ಟಿಗೆ ಸೇರಿಸಿ',
    added: 'ಪಟ್ಟಿಯಲ್ಲಿದೆ',
    viewSteps: 'ಹಂತಗಳು ಮತ್ತು ಅರ್ಜಿ',
    missingOne: 'ಪರಿಶೀಲಿಸಬೇಕಾದ ಒಂದು ವಿಷಯ',
    needsVerification: 'ಅರ್ಹತೆಗಾಗಿ ಇದನ್ನು ದೃಢೀಕರಿಸಿ',
    open: 'ಮುಕ್ತ',
    closingSoonPill: 'ಶೀಘ್ರ ಮುಕ್ತಾಯ',
    closed: 'ಮುಚ್ಚಲಾಗಿದೆ',
    state: 'ರಾಜ್ಯ',
    central: 'ಕೇಂದ್ರ',
    aidte: 'ಎಐಸಿಟಿಇ',
    stepsToApply: 'ಅರ್ಜಿ ಹಂತಗಳು',
    officialPortal: 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್',
    requiredDocs: 'ಅಗತ್ಯ ದಾಖಲೆಗಳು',
    close: 'ಮುಚ್ಚಿ',
    checklistTitle: 'ನಿಮ್ಮ ದಾಖಲೆಗಳ ಪಟ್ಟಿ',
    checklistSubtitle: 'ನೀವು ಉಳಿಸಿದ ಎಲ್ಲ ಯೋಜನೆಗಳಿಂದ — ನಕಲುಗಳಿಲ್ಲದೆ.',
    readiness: 'ಸಿದ್ಧತೆ',
    print: 'ಮುದ್ರಿಸಿ / PDF ಆಗಿ ಉಳಿಸಿ',
    noSchemesSelected: 'ಇನ್ನೂ ಯೋಜನೆಗಳನ್ನು ಆಯ್ಕೆ ಮಾಡಿಲ್ಲ. ಪಟ್ಟಿಯನ್ನು ರಚಿಸಲು ಫಲಿತಾಂಶಗಳಿಂದ ಸೇರಿಸಿ.',
    helpdesk: 'RightScholar ಸಹಾಯಕ',
    helpdeskSubtitle: 'ಪೋರ್ಟಲ್ ಪ್ರಶ್ನೆಗಳು, ಖಾಸಗಿಯಾಗಿ',
    askAnything: 'ಪೋರ್ಟಲ್ ಪ್ರಶ್ನೆ ಕೇಳಿ',
    askPlaceholder: 'ಆಧಾರ್–ಬ್ಯಾಂಕ್ ಜೋಡಣೆಯನ್ನು ಹೇಗೆ ಪರಿಶೀಲಿಸುವುದು?',
    instantFallback: 'ತಕ್ಷಣದ ಉತ್ತರ · ಸಾಧನದಲ್ಲಿಯೇ ಹುಡುಕಾಟ',
    semanticReady: 'ಶಬ್ದಾರ್ಥ ಮಾದರಿ ಸಿದ್ಧ',
    semanticLoading: 'ಶಬ್ದಾರ್ಥ ಮಾದರಿ ಸಿದ್ಧವಾಗುತ್ತಿದೆ…',
    semanticFallback: 'ತಕ್ಷಣದ ಸಾಧನ-ಹುಡುಕಾಟ ಬಳಸಲಾಗುತ್ತಿದೆ',
    quickQuestions: 'ಸಾಮಾನ್ಯ ಪ್ರಶ್ನೆಗಳು',
    verifiedLink: 'ಪರಿಶೀಲಿಸಿದ ಅಧಿಕೃತ ಲಿಂಕ್',
    footerVerified: 'ಯೋಜನೆಯ ಡೇಟಾವನ್ನು 20 ನವೆಂಬರ್ 2026 ರಂದು ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
    privacy: '100% ಸಾಧನದಲ್ಲೇ · ಯಾವುದೇ ಡೇಟಾ ಸರ್ವರ್‍ಗೆ ಕಳುಹಿಸಲಾಗುವುದಿಲ್ಲ',
    attribution: 'brundag22 ಅವರ ಶೈಕ್ಷಣಿಕ ಪ್ರೋಟೋಟೈಪ್ · ನಿಯಮಾಧಾರಿತ, ವಿವರಣಾತ್ಮಕ, ಖಾಸಗಿ.',
    emptyProfile: 'ಹೊರತೆಗೆದ ವಿವರಗಳು ಇಲ್ಲಿ ಚಿಪ್‍ಗಳಾಗಿ ಕಾಣಿಸುತ್ತವೆ.',
    followUpHint: 'ಒಂದು ಸಣ್ಣ ಪ್ರಶ್ನೆ:',
    applyNow: 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್‍ನಲ್ಲಿ ಅರ್ಜಿ',
  },
};
