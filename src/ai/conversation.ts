import { SCHEMES } from '../data/schemes';
import { matchAll } from '../engine/matcher';
import type { ChatMessage, Lang, MatchResult, Scheme, UserProfile } from '../types';
import { answerFollowUp } from './knowledgeBase';
import { describeProfile, extractProfile } from './entityExtractor';

export interface ConversationState {
  messages: ChatMessage[];
  profile: UserProfile;
  askedFields: string[];
  stage: 'greeting' | 'gathering' | 'results' | 'followup';
}

const uid = () => Math.random().toString(36).slice(2, 10);

const ALIASES: Partial<Record<keyof UserProfile, keyof UserProfile>> = {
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

/** Keep the explicit field names required by the academic intake schema in sync. */
export function normalizeProfile(profile: UserProfile): UserProfile {
  const next: UserProfile = { ...profile };
  for (const [canonical, alias] of Object.entries(ALIASES) as Array<[keyof UserProfile, keyof UserProfile]>) {
    const value = next[canonical];
    if (value !== undefined && next[alias] === undefined) {
      (next as Record<keyof UserProfile, unknown>)[alias] = value;
    }
    const reverse = next[alias];
    if (reverse !== undefined && next[canonical] === undefined) {
      (next as Record<keyof UserProfile, unknown>)[canonical] = reverse;
    }
  }
  return next;
}

export function initialConversation(lang: Lang): ConversationState {
  return {
    messages: [
      {
        id: uid(),
        role: 'assistant',
        text:
          lang === 'kn'
            ? 'ನಮಸ್ಕಾರ. ನಿಮ್ಮ ಶಿಕ್ಷಣ, ವರ್ಗ ಮತ್ತು ಕುಟುಂಬದ ಆದಾಯವನ್ನು ನಮೂದಿಸಿ. ಇಂಗ್ಲಿಷ್ ಅಥವಾ ಕನ್ನಡದಲ್ಲಿ ಉತ್ತರಿಸಬಹುದು.'
            : 'Welcome. Please state your education level, category and annual family income. You may write in English or Kannada.',
      },
    ],
    profile: {},
    askedFields: [],
    stage: 'greeting',
  };
}

const increment = (lang: Lang) =>
  [
    lang === 'kn' ? 'ದಾಖಲಾಯಿತು' : 'Noted',
    lang === 'kn' ? 'ಅರ್ಥಮಾಡಿಕೊಂಡೆ' : 'Understood',
    lang === 'kn' ? 'ಗ್ರಹಿಸಲಾಯಿತು' : 'Recorded',
    lang === 'kn' ? 'ತಿಳಿದುಕೊಂಡೆ' : 'Got it',
  ];

function questionFor(field: string, lang: Lang): string {
  if (field === 'education_level') {
    return lang === 'kn'
      ? 'ನೀವು ಯಾವ ಹಂತದಲ್ಲಿ ಓದುತ್ತಿದ್ದೀರಿ — ಶಾಲೆ, ಡಿಪ್ಲೊಮಾ, ಪದವಿ ಅಥವಾ ಸ್ನಾತಕೋತ್ತರ?'
      : 'Which level are you studying at — school, diploma, undergraduate or postgraduate?';
  }
  if (field === 'category') {
    return lang === 'kn'
      ? 'ನಿಮ್ಮ ವರ್ಗ ಯಾವುದು — SC, ST, OBC (2A/2B/3A...) ಅಥವಾ General?'
      : 'Which category applies to you — SC, ST, OBC (2A/2B/3A...), or General?';
  }
  return lang === 'kn'
    ? 'ನಿಮ್ಮ ಕುಟುಂಬದ ವಾರ್ಷಿಕ ಆದಾಯ ಎಷ್ಟು? (ಉದಾ: 1.2 ಲಕ್ಷ)'
    : 'What is your family’s annual income? (for example, 1.2 lakh)';
}

function criticalMissing(profile: UserProfile, askedFields: string[]): string | undefined {
  const values: Array<[string, unknown]> = [
    ['education_level', profile.education_level ?? profile.educationLevel],
    ['category', profile.category_code ?? profile.category],
    ['annual_income', profile.annual_income ?? profile.annualIncome],
  ];
  return values.find(([field, value]) => value === undefined && !askedFields.includes(field))?.[0];
}

export function applyUserMessage(
  state: ConversationState,
  text: string,
  lang: Lang,
  schemes: Scheme[] = SCHEMES,
): ConversationState {
  const trimmed = text.trim();
  if (!trimmed) return state;

  const extraction = extractProfile(trimmed, lang);
  const merged = normalizeProfile({ ...state.profile, ...extraction.profile });

  const newlyUnderstood = describeProfile(extraction.profile, lang)
    .filter((field) => state.profile[field.key] === undefined)
    .map((field) => field.display);
  const askedFields = [...state.askedFields];
  const turn = increment(lang)[state.messages.length % 4];
  let reply: string;
  let results: MatchResult[] | undefined;
  let stage: ConversationState['stage'];

  const wantsResults = /\b(show|list|schemes|results|eligible|match)\b/.test(trimmed.toLowerCase());
  const followUp = /\b(total|benefit|document|certificate|renew|reset|explain|about|portal|hostel|private pg)\b/i.test(trimmed.toLowerCase());

  if (wantsResults || (!criticalMissing(merged, askedFields) && newlyUnderstood.length > 0) || followUp) {
    stage = 'results';
    results = matchAll(schemes, merged);
    const context = answerFollowUp(trimmed, { profile: merged, results, schemes }, lang);
    if (context.reset) {
      return initialConversation(lang);
    }
    if (context.results) results = context.results;
    reply = `${turn}. ${context.text}`;
  } else {
    stage = 'gathering';
    if (newlyUnderstood.length === 0 && askedFields.length > 0) {
      // No new information: restate the pending question with varied phrasing.
      reply = `${turn}. ${questionFor(askedFields[askedFields.length - 1], lang)}`;
    } else {
      const nextMissing = criticalMissing(merged, askedFields);
      if (nextMissing) askedFields.push(nextMissing);
      const base = newlyUnderstood.length
        ? `${turn}: ${newlyUnderstood.join(', ')}.`
        : lang === 'kn'
          ? 'ಆ ವಿವರ ಇನ್ನೂ ದೊರಕಲಿಲ್ಲ.'
          : 'I could not capture that detail yet.';
      reply = nextMissing ? `${base} ${questionFor(nextMissing, lang)}` : `${base} ${questionFor('annual_income', lang)}`;
    }
  }

  const userMessage: ChatMessage = { id: uid(), role: 'user', text: trimmed };
  const assistantMessage: ChatMessage = {
    id: uid(),
    role: 'assistant',
    text: reply,
    followUp: stage === 'gathering',
    results,
  };

  return {
    messages: [...state.messages, userMessage, assistantMessage],
    profile: merged,
    askedFields,
    stage,
  };
}
