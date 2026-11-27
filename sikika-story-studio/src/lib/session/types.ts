export const CONSENT_NOTICE_VERSION = "demo-consent-v0.1";

export const MIN_NEWSROOM_CODE_LENGTH = 10;

export const SCAFFOLD_SECTIONS = [
  "orientation",
  "complication",
  "response",
  "resolution",
  "reflection",
] as const;

export type ScaffoldSection = (typeof SCAFFOLD_SECTIONS)[number];

export const SCAFFOLD_LABELS: Record<ScaffoldSection, string> = {
  orientation: "Orientation",
  complication: "Complication",
  response: "Response",
  resolution: "Resolution",
  reflection: "Reflection",
};

export const SCAFFOLD_HINTS: Record<ScaffoldSection, string> = {
  orientation:
    "Where and when this begins, and who is part of it. Leave it open if the story does not start in one place.",
  complication:
    "What changed, or what is difficult. It does not have to be a single event.",
  response:
    "What you or your community did, felt, or decided. It can be collective.",
  resolution:
    "What happened next, or what is still open. It is fine to leave this unresolved.",
  reflection:
    "What you want someone to understand. This can be a question rather than a conclusion.",
};

export type SessionState =
  | "CONSENT_PENDING"
  | "STORY_INTAKE"
  | "IDENTIFIER_WARNING_REVIEW"
  | "FOLLOW_UP_ROUND_1"
  | "FOLLOW_UP_ROUND_2"
  | "STRUCTURED_DRAFT_REVIEW"
  | "DECISION_PENDING"
  | "PRIVATE_RETAINED"
  | "SHARE_CONFIRMATION"
  | "LEAD_SHARED"
  | "PAUSED"
  | "ENDED"
  | "DISCARDED"
  | "FAILED_SAFELY";

export const EXIT_STATES: SessionState[] = [
  "PAUSED",
  "ENDED",
  "DISCARDED",
  "FAILED_SAFELY",
];

export const TERMINAL_STATES: SessionState[] = [
  "PRIVATE_RETAINED",
  "LEAD_SHARED",
  "ENDED",
  "DISCARDED",
  "FAILED_SAFELY",
];

export type IdentifierCategory =
  | "phone_number"
  | "email_address"
  | "case_number"
  | "exact_address"
  | "named_location"
  | "camp_block_zone"
  | "clinic_or_school"
  | "person_name";

export type IdentifierMatch = {
  id: string;
  category: IdentifierCategory;
  label: string;
  value: string;
  start: number;
  end: number;
};

export type FollowUpQuestion = {
  id: string;
  round: 1 | 2;
  text: string;
};

export type FollowUpAnswer = {
  questionId: string;
  round: 1 | 2;
  question: string;
  answer: string | null;
  skipped: boolean;
};

export type DraftSections = Record<ScaffoldSection, string>;

export type ConsentRecord = {
  acknowledged: boolean;
  noticeVersion: string;
  acknowledgedAt: string | null;
};

export type ShareDecision = {
  decision: "private" | "shared" | null;
  confirmedAt: string | null;
  shareConfirmed: boolean;
};

export type LocationChoice = "keep" | "generalize";

export type ContactPreference = "share_contact" | "anonymous";

export type LeadSheet = {
  label: "Unverified Story Lead — Requires Independent Reporting";
  aiAssistedNote: string;
  summary: string;
  topic: string;
  redactedCount: number;
  generatedAt: string;
};

export type SessionEvent = {
  at: string;
  type: string;
  detail?: string;
};

export type StorySession = {
  state: SessionState;
  stateBeforePause: SessionState | null;
  consent: ConsentRecord;
  storyText: string;
  identifierMatches: IdentifierMatch[];
  warningAcknowledged: boolean;
  questions: FollowUpQuestion[];
  answers: FollowUpAnswer[];
  currentQuestionIndex: number;
  draft: DraftSections;
  fullStory: string;
  draftEdited: boolean;
  decision: ShareDecision;
  leadSheet: LeadSheet | null;
  locationChoice: LocationChoice | null;
  contactPreference: ContactPreference | null;
  contactInfo: string | null;
  events: SessionEvent[];
  aiStage: "followup" | "draft_ready" | "lead_sheet_ready" | "escalation" | null;
  aiRoundNumber: number | null;
  aiClosingMessage: string | null;
  aiIdentifiableInfoDetected: boolean;
  aiIdentifiableInfoNotes: string | null;
  aiRequiresHumanReview: boolean;
  aiReviewReason: string | null;
  aiDraftTitle: string | null;
  aiLastError: string | null;
  aiCallCount: number;
};

export type FeedStory = {
  id: string;
  title: string;
  body: string;
  excerpt: string;
  sharedAt: string;
  readingMinutes: number;
  label: string;
  isAnonymous: boolean;
  contactRequested: boolean;
  contactInfo: string | null;
};
