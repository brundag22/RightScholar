/**
 * Canonical domain schema for RightScholar.
 * Eligibility is decided only by pure predicates over `UserProfile`.
 * All scheme metadata is curated, offline and versioned with `last_verified_at`.
 */

export type Lang = 'en' | 'kn';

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
export type Provider = 'State' | 'Central' | 'AICTE' | 'UGC';
export type SchemeStatus = 'OPEN' | 'CLOSING SOON' | 'CLOSED';

export type DocOffice =
  | 'Nadakacheri / Seva Sindhu'
  | 'College Office'
  | 'Bank / NPCI'
  | 'Personal Docs';

/** The only mutable input to the rules engine. */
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
  /** Explicit aliases used by the conversational intake and conversation state. */
  annual_income?: number;
  category_code?: Category;
  education_level?: EducationLevel;
  course_stream?: Stream;
  domicile_state?: string;
  is_farmer_child?: boolean;
  is_hosteller?: boolean;
  is_pwd?: boolean;
  is_minority?: boolean;
  is_rural?: boolean;
}

export type CriterionState = 'met' | 'unmet' | 'unknown';

export interface Criterion {
  id: string;
  label: Bio;
  hint?: Bio;
  evaluate: (profile: UserProfile) => CriterionState;
}

/** Curated administrative metadata for one scheme. */
export interface SchemeMeta {
  year_launched: number;
  ministry_or_department: string;
  portal_name: string;
  portal_overview: string;
  renewal_rules: string;
  common_rejection_reasons: string[];
}

export interface Scheme extends SchemeMeta {
  id: string;
  /** Canonical public field names. */
  name: string;
  name_kn: string;
  provider: Provider;
  benefit_amount: number;
  benefit_summary: string;
  benefit_summary_kn: string;
  rules: Criterion[];
  required_document_ids: string[];
  deadline: string;
  status: SchemeStatus;
  last_verified_at: string;
  official_url: string;
  application_steps: Bio[];

  /** Backwards-compatible aliases used by the existing list components. */
  title: Bio;
  benefit: number;
  benefitLabel: Bio;
  summary: Bio;
  documents: string[];
  criteria: Criterion[];
  steps: Bio[];
  tags: Bio[];
  verifiedOn: string;
  officialUrl: string;
}

export type DeadlineStatus = SchemeStatus;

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
  matchReasons: Bio[];
  missingCriteria: MissingCriterion[];
  score: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  followUp?: boolean;
  /** Rich result cards rendered inline in the conversation. */
  results?: MatchResult[];
}

export type ConversationStage = 'greeting' | 'gathering' | 'results' | 'followup';

/* ------------------------------------------------------------------ *
 * RightScholar 2.0 — application, profile and persistence types
 * ------------------------------------------------------------------ */

/** Extended student profile used by the multi-step eligibility checker. */
export interface StudentProfile extends UserProfile {
  fullName?: string;
  mobile?: string;
  district?: string;
  yearOfStudy?: number;
  marksObtained?: number;
  marksMaximum?: number;
  previousYearPercentage?: number;
  /** Free-text notes about scheme-specific conditions the student declares. */
  conditions?: Record<string, string | boolean>;
}

export type ApplicationStatus =
  | 'Not Applied'
  | 'Preparing Documents'
  | 'Submitted'
  | 'Under Verification'
  | 'Approved'
  | 'Rejected';

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Not Applied',
  'Preparing Documents',
  'Submitted',
  'Under Verification',
  'Approved',
  'Rejected',
];

export interface ApplicationRecord {
  id: string;
  schemeId: string;
  status: ApplicationStatus;
  notes: string;
  startedAt: string;
  updatedAt: string;
  submittedAt?: string;
  referenceNumber?: string;
}

export type DocumentStatus = 'not_started' | 'available' | 'uploaded';

export interface DocRecord {
  id: string;
  docId: string;
  status: DocumentStatus;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  uploadedAt?: string;
  note?: string;
  /** Local-only object URL for preview; never persisted to the cloud. */
  previewUrl?: string;
}

export interface NotificationRecord {
  id: string;
  kind: 'deadline' | 'reminder' | 'system' | 'application';
  title: string;
  body: string;
  schemeId?: string;
  dueDate?: string;
  createdAt: string;
  read: boolean;
}

export interface RecentRecord {
  schemeId: string;
  viewedAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  reply?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditRecord {
  id: string;
  actor: string;
  action: string;
  target: string;
  createdAt: string;
}

export interface SchemeOverride {
  id: string;
  scheme: Scheme;
  archived: boolean;
  verified: boolean;
  updatedAt: string;
}

export type EligibilityCategory = 'eligible' | 'ineligible' | 'insufficient';

export interface EligibilityAssessment {
  schemeId: string;
  category: EligibilityCategory;
  score: number;
  met: Bio[];
  unmet: Bio[];
  unknown: Bio[];
  hints: Bio[];
}

export interface ChatCitation {
  schemeId: string;
  name: string;
  lastVerifiedAt: string;
  officialUrl: string;
}

export interface ChatReply {
  text: string;
  citations: ChatCitation[];
  confidence: 'grounded' | 'unavailable';
}
