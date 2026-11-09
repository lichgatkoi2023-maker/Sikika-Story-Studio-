import type { SessionState } from "./types";

export const MAX_QUESTION_ROUNDS = 2;
export const MAX_TOTAL_QUESTIONS = 5;
export const MAX_ROUND_1_QUESTIONS = 3;
export const MAX_ROUND_2_QUESTIONS = 2;

export const ALLOWED_TRANSITIONS: Record<SessionState, SessionState[]> = {
  CONSENT_PENDING: ["STORY_INTAKE", "ENDED", "DISCARDED"],
  STORY_INTAKE: [
    "IDENTIFIER_WARNING_REVIEW",
    "FOLLOW_UP_ROUND_1",
    "STRUCTURED_DRAFT_REVIEW",
    "ENDED",
    "DISCARDED",
  ],
  IDENTIFIER_WARNING_REVIEW: [
    "STORY_INTAKE",
    "FOLLOW_UP_ROUND_1",
    "STRUCTURED_DRAFT_REVIEW",
    "ENDED",
    "DISCARDED",
  ],
  FOLLOW_UP_ROUND_1: [
    "STORY_INTAKE",
    "FOLLOW_UP_ROUND_2",
    "STRUCTURED_DRAFT_REVIEW",
    "ENDED",
    "DISCARDED",
  ],
  FOLLOW_UP_ROUND_2: [
    "STORY_INTAKE",
    "STRUCTURED_DRAFT_REVIEW",
    "ENDED",
    "DISCARDED",
  ],
  STRUCTURED_DRAFT_REVIEW: ["DECISION_PENDING", "ENDED", "DISCARDED"],
  DECISION_PENDING: [
    "PRIVATE_RETAINED",
    "SHARE_CONFIRMATION",
    "ENDED",
    "DISCARDED",
  ],
  SHARE_CONFIRMATION: ["LEAD_SHARED", "PRIVATE_RETAINED", "ENDED", "DISCARDED"],
  PRIVATE_RETAINED: [],
  LEAD_SHARED: [],
  PAUSED: [],
  ENDED: [],
  DISCARDED: [],
  FAILED_SAFELY: [],
};

export function canTransition(from: SessionState, to: SessionState): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function isPausable(state: SessionState): boolean {
  return ALLOWED_TRANSITIONS[state].length > 0;
}

export function isTerminal(state: SessionState): boolean {
  return ALLOWED_TRANSITIONS[state].length === 0;
}

export function roundForState(state: SessionState): 1 | 2 | null {
  if (state === "FOLLOW_UP_ROUND_1") return 1;
  if (state === "FOLLOW_UP_ROUND_2") return 2;
  return null;
}

export function maxQuestionsForRound(round: 1 | 2): number {
  return round === 1 ? MAX_ROUND_1_QUESTIONS : MAX_ROUND_2_QUESTIONS;
}

export function totalQuestionsUsed(
  answers: { skipped: boolean }[],
): number {
  return answers.length;
}

export function canOpenRound(
  round: 1 | 2,
  answers: { round: 1 | 2 }[],
): boolean {
  if (round === 1) return true;
  if (round > MAX_QUESTION_ROUNDS) return false;
  return answers.length < MAX_TOTAL_QUESTIONS;
}
