/** Shared domain types. The rules engine only ever reads plain data from here. */

export type Lang = 'en' | 'kn';

/** Bilingual copy — every user-visible string in the dataset has both variants. */
export interface Bio {
  en: string;
  kn: string;
}

export type Category =
  | 'SC'
  | 'ST'
  | 'OBC-1'
  | 'OBC-2A'
  | 'OBC-2B'
  | 'OBC-3A'
  | 'OBC-3B'
  | 'General';

export type EducationLevel = 'school' | 'diploma' | 'ug' | 'pg' | 'phd';
export type Gender = 'female' | 'male' | 'other';
export type Stream = 'science' | 'engineering' | 'arts' | 'commerce' | 'other';
export type Provider = 'State' | 'Central' | 'AICTE';

export type DocOffice =
  | 'Nadakacheri / Seva Sindhu'
  | 'College Office'
  | 'Bank / NPCI'
  | 'Personal Docs';

/** The ONLY mutable input to the eligibility engine. */
export interface UserProfile {
  annualIncome?: number;
  category?: Category;
  educationLevel?: EducationLevel;
  course?: string;
  stream?: Stream;
  gender?: Gender;
  age?: number;
  rural?: boolean;
  farmerChild?: boolean;
  labourFamily?: boolean;
  hosteller?: boolean;
  minority?: boolean;
  pwd?: boolean;
  state?: string;
}

export type CriterionState = 'met' | 'unmet' | 'unknown';

/**
 * A deterministic, side-effect-free predicate. `unknown` means the user has
 * not supplied the value yet — it can never be treated as a pass.
 */
export interface Criterion {
  id: string;
  label: Bio;
  hint?: Bio;
  evaluate: (profile: UserProfile) => CriterionState;
}

export interface Scheme {
  id: string;
  title: Bio;
  provider: Provider;
  benefit: number;
  benefitLabel: Bio;
  deadline: string;
  officialUrl: string;
  summary: Bio;
  documents: string[];
  criteria: Criterion[];
  steps: Bio[];
  tags: Bio[];
  verifiedOn: string;
}

export interface DocRequirement {
  id: string;
  name: Bio;
  office: DocOffice;
  note?: Bio;
}

export interface MissingCriterion {
  label: Bio;
  state: Exclude<CriterionState, 'met'>;
  hint?: Bio;
}

export interface MatchResult {
  scheme: Scheme;
  eligible: boolean;
  nearMiss: boolean;
  /** Proof list: every criterion that was deterministically satisfied. */
  matchReasons: Bio[];
  missingCriteria: MissingCriterion[];
  score: number;
}

export type DeadlineStatus = 'OPEN' | 'CLOSING SOON' | 'CLOSED';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  followUp?: boolean;
}
