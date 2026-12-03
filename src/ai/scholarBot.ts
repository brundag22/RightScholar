import Fuse from 'fuse.js';
import { DOCUMENTS } from '../data/schemes';
import { deadlineStatus } from '../engine/matcher';
import { t } from '../i18n/ui';
import type { ChatReply, ChatCitation, Lang, Scheme, StudentProfile } from '../types';

interface Intent {
  key: 'eligibility' | 'documents' | 'deadline' | 'amount' | 'apply' | 'renewal' | 'list' | 'verification';
  pattern: RegExp;
}

const INTENTS: Intent[] = [
  { key: 'documents', pattern: /document|certificate|paper|proof|ದಾಖಲ|ಪ್ರಮಾಣಪತ್ರ/i },
  { key: 'deadline', pattern: /deadline|last date|closing|due date|ಗಡುವು|ಅಂತಿಮ ದಿನ/i },
  { key: 'renewal', pattern: /renew|next year|continuation|ನವೀಕರಣ|ಮುಂದಿನ ವರ್ಷ/i },
  { key: 'amount', pattern: /amount|benefit|how much|rupees|₹|ಪ್ರಯೋಜನ|ಮೊತ್ತ|ಎಷ್ಟು/i },
  { key: 'apply', pattern: /apply|application|how do i|process|steps| ಅರ್ಜಿ|ಅರ್ಜಿ|ಹೇಗೆ/i },
  { key: 'eligibility', pattern: /eligib|qualif|income|category|who can|arha|ಅರ್ಹ|ಆದಾಯ|ವರ್ಗ/i },
  { key: 'verification', pattern: /verif|official|source|trusted|parishīlane|ಪರಿಶೀಲನೆ|ಅಧಿಕೃತ/i },
  { key: 'list', pattern: /list|which schemes|show schemes|all schemes|ಯಾವ ಯೋಜನೆ|ಪಟ್ಟಿ/i },
];

const citation = (scheme: Scheme): ChatCitation => ({
  schemeId: scheme.id,
  name: scheme.name,
  lastVerifiedAt: scheme.last_verified_at,
  officialUrl: scheme.official_url,
});

function findSchemes(question: string, schemes: Scheme[]): Scheme[] {
  const fuse = new Fuse(schemes, {
    keys: ['name', 'name_kn', 'portal_name', 'ministry_or_department'],
    threshold: 0.42,
    ignoreLocation: true,
  });
  const direct = fuse.search(question).slice(0, 3).map((hit) => hit.item);
  if (direct.length) return direct;

  // Fallback: match a distinctive word from the question to a scheme name.
  const words = question.toLowerCase().split(/[^a-z0-9\u0c80-\u0cff]+/).filter((word) => word.length >= 4);
  const matched = schemes.filter((scheme) => {
    const haystack = `${scheme.name} ${scheme.name_kn} ${scheme.id}`.toLowerCase();
    return words.some((word) => haystack.includes(word));
  });
  return matched.slice(0, 3);
}

function line(scheme: Scheme, text: string): string {
  return `• ${scheme.name}: ${text}`;
}

/**
 * Grounded question answering. Every sentence comes from curated scheme
 * fields. If no relevant record exists, the reply is explicitly unavailable.
 */
export function answerQuestion(question: string, lang: Lang, schemes: Scheme[], profile?: StudentProfile): ChatReply {
  const clean = question.trim();
  if (!clean) return { text: t(lang, 'assistantGreeting'), citations: [], confidence: 'grounded' };

  const intent = INTENTS.find((item) => item.pattern.test(clean));
  const found = findSchemes(clean, schemes);
  let targets = found;

  if (!targets.length && intent?.key === 'eligibility' && profile && Object.keys(profile).length > 0) {
    // Without a named scheme, ground the answer in the student's profile using
    // the deterministic engine rather than guessing.
    targets = schemes.filter((scheme) => {
      const missingIncome = profile.annualIncome === undefined && scheme.rules.some((rule) => rule.id.startsWith('income-'));
      const missingCategory = profile.category === undefined && scheme.rules.some((rule) => rule.id.startsWith('category-'));
      return !missingIncome && !missingCategory;
    }).slice(0, 4);
  }

  if (!targets.length) {
    return { text: t(lang, 'noAnswer'), citations: [], confidence: 'unavailable' };
  }

  const kn = lang === 'kn';
  const lines: string[] = [];
  const citations = targets.map(citation);

  switch (intent?.key) {
    case 'documents':
      targets.forEach((scheme) => {
        const names = scheme.required_document_ids.map((id) => DOCUMENTS[id]?.name[lang] ?? id);
        lines.push(line(scheme, names.length ? names.join(', ') : (DOCUMENTS[scheme.documents[0]]?.name[lang] ?? t(lang, 'notAvailable'))));
      });
      break;
    case 'deadline':
      targets.forEach((scheme) => {
        const status = deadlineStatus(scheme.deadline);
        lines.push(line(scheme, `${scheme.deadline} · ${status}. ${kn ? 'ದಿನಾಂಕವನ್ನು ಅಧಿಕೃತ ಪೋರ್ಟಲ್‍ನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ.' : 'Confirm the date on the official portal.'}`));
      });
      break;
    case 'amount':
      targets.forEach((scheme) => lines.push(line(scheme, scheme.benefit_summary)));
      break;
    case 'renewal':
      targets.forEach((scheme) => lines.push(line(scheme, scheme.renewal_rules)));
      break;
    case 'apply':
      targets.forEach((scheme) => lines.push(line(scheme, scheme.application_steps.map((step, index) => `${index + 1}) ${step[lang]}`).join(' · '))));
      break;
    case 'verification':
      targets.forEach((scheme) => lines.push(line(scheme, `${scheme.portal_name} · ${scheme.last_verified_at} · ${scheme.official_url}`)));
      break;
    case 'eligibility':
      targets.forEach((scheme) => lines.push(line(scheme, scheme.rules.map((rule) => rule.label[lang]).join(' · '))));
      break;
    case 'list':
    default:
      targets.forEach((scheme) => lines.push(line(scheme, `${scheme.benefit_summary} · ${scheme.deadline} · ${kn ? scheme.summary.kn : scheme.summary.en}`)));
  }

  const preface = intent?.key === 'list'
    ? (kn ? 'ಸಂಗ್ರಹಿಸಿದ ದಾಖಲೆಗಳಲ್ಲಿ ಈ ಯೋಜನೆಗಳಿವೆ:' : 'These records are in the curated directory:')
    : (kn ? 'ಸಂಗ್ರಹಿಸಿದ ದಾಖಲೆಗಳ ಪ್ರಕಾರ:' : 'From the curated records:');

  const footer = kn
    ? 'ಇದು ಮಾದರಿ ಡೇಟಾದಿಂದ ಬಂದ ಉತ್ತರ. ಅರ್ಜಿಯ ಮೊದಲು ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ಪರಿಶೀಲಿಸಿ.'
    : 'This answer comes from sample records. Verify on the official portal before applying.';

  return {
    text: [preface, ...lines, footer].join('\n'),
    citations,
    confidence: 'grounded',
  };
}

export function suggestedQuestions(lang: Lang): string[] {
  return [t(lang, 'sampleQ1'), t(lang, 'sampleQ2'), t(lang, 'sampleQ3'), t(lang, 'sampleQ4')];
}
