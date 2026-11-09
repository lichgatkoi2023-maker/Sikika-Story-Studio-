import { detectIdentifiers, generalizeLocations } from "@/lib/session/identifiers";
import {
  MAX_TOTAL_QUESTIONS,
  canTransition,
  isPausable,
} from "@/lib/session/machine";
import { buildMockLeadSheet } from "@/lib/session/mockAi";
import {
  deriveTitleFromStory,
  joinDraftSections,
  stripInterviewArtifacts,
} from "@/lib/session/draft";
import { addFeedStory } from "@/lib/server/feedStore";
import {
  AiIntakeError,
  draftHasContent,
  requestStoryIntake,
  type AiFormStage,
  type AiIntakeResult,
} from "@/lib/server/aiStoryIntake";
import { readSessionId } from "@/lib/server/sessionCookie";
import {
  CONSENT_NOTICE_VERSION,
  type ContactPreference,
  type DraftSections,
  type FollowUpQuestion,
  type LocationChoice,
  type SessionState,
  type StorySession,
} from "@/lib/session/types";

export class SessionError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "SessionError";
    this.status = status;
  }
}

const EMPTY_DRAFT: DraftSections = {
  orientation: "",
  complication: "",
  response: "",
  resolution: "",
  reflection: "",
};

function now(): string {
  return new Date().toISOString();
}

export function createSession(): StorySession {
  return {
    state: "CONSENT_PENDING",
    stateBeforePause: null,
    consent: {
      acknowledged: false,
      noticeVersion: CONSENT_NOTICE_VERSION,
      acknowledgedAt: null,
    },
    storyText: "",
    identifierMatches: [],
    warningAcknowledged: false,
    questions: [],
    answers: [],
    currentQuestionIndex: 0,
    draft: { ...EMPTY_DRAFT },
    fullStory: "",
    draftEdited: false,
    decision: { decision: null, confirmedAt: null, shareConfirmed: false },
    leadSheet: null,
    locationChoice: null,
    contactPreference: null,
    contactInfo: null,
    events: [],
    aiStage: null,
    aiRoundNumber: null,
    aiClosingMessage: null,
    aiIdentifiableInfoDetected: false,
    aiIdentifiableInfoNotes: null,
    aiRequiresHumanReview: false,
    aiReviewReason: null,
    aiDraftTitle: null,
    aiLastError: null,
    aiCallCount: 0,
  };
}

function log(session: StorySession, type: string, detail?: string): void {
  session.events.push({ at: now(), type, detail });
}

function transition(session: StorySession, to: SessionState): void {
  const from = session.state;
  if (!canTransition(from, to)) {
    throw new SessionError(`Cannot move from ${from} to ${to}.`, 409);
  }
  session.state = to;
  log(session, "state_transition", `${from} -> ${to}`);
}

function currentRound(session: StorySession): 1 | 2 | null {
  if (session.state === "FOLLOW_UP_ROUND_1") return 1;
  if (session.state === "FOLLOW_UP_ROUND_2") return 2;
  return null;
}

// The AI has no memory of its own, so the engine rebuilds the full
// conversation transcript from the persisted session on every call.
async function currentSessionId(): Promise<string> {
  const id = await readSessionId();
  if (!id) {
    throw new SessionError("No active session. Start a new session first.", 401);
  }
  return id;
}

function buildConversationHistory(
  session: StorySession,
  formStage: AiFormStage,
): string {
  let history = `STORYTELLER INITIAL STORY:\n${session.storyText}`;
  if (formStage === "round1_answers" || formStage === "round2_answers") {
    const round1 = answersBlock(session, 1);
    if (round1) history += `\n\nROUND 1 ANSWERS:\n${round1}`;
  }
  if (formStage === "round2_answers") {
    const round2 = answersBlock(session, 2);
    if (round2) history += `\n\nROUND 2 ANSWERS:\n${round2}`;
  }
  return history;
}

function applyAiMetadata(session: StorySession, result: AiIntakeResult): void {
  session.aiStage = result.stage;
  session.aiRoundNumber = result.roundNumber;
  session.aiClosingMessage = result.closingMessage;
  session.aiIdentifiableInfoDetected = result.identifiableInfoDetected;
  session.aiIdentifiableInfoNotes = result.identifiableInfoNotes;
  session.aiRequiresHumanReview = result.requiresHumanReview;
  session.aiReviewReason = result.reviewReason;
  session.aiDraftTitle = result.draftTitle;
  session.aiLastError = null;
  session.aiCallCount += 1;
}

async function callStoryIntake(
  session: StorySession,
  formStage: AiFormStage,
): Promise<AiIntakeResult> {
  const currentRoundNumber =
    formStage === "initial_story" ? 1 : formStage === "round1_answers" ? 2 : 3;
  try {
    const result = await requestStoryIntake({
      sessionId: await currentSessionId(),
      formStage,
      currentRound: currentRoundNumber,
      conversationHistory: buildConversationHistory(session, formStage),
    });
    applyAiMetadata(session, result);
    return result;
  } catch (error) {
    if (error instanceof AiIntakeError) {
      session.aiLastError = error.message;
      log(session, "ai_error", error.message);
      throw new SessionError(error.message, error.status);
    }
    throw error;
  }
}

function aiQuestionsToFollowUp(
  questions: string[],
  round: 1 | 2,
): FollowUpQuestion[] {
  return questions.map((text, index) => ({
    id: `ai-r${round}-q${index + 1}`,
    round,
    text,
  }));
}

function answersBlock(session: StorySession, round: 1 | 2): string {
  return session.answers
    .filter((answer) => answer.round === round)
    .map(
      (answer) =>
        `Q: ${answer.question}\nA: ${answer.skipped ? "(skipped)" : answer.answer ?? ""}`,
    )
    .join("\n");
}

function applyAiDraft(
  session: StorySession,
  draft: DraftSections,
  fullStoryFromAi: string | null,
): void {
  session.draft = draft;
  session.fullStory =
    fullStoryFromAi && fullStoryFromAi.trim()
      ? stripInterviewArtifacts(fullStoryFromAi)
      : joinDraftSections(draft);
  if (!session.aiDraftTitle?.trim()) {
    session.aiDraftTitle = deriveTitleFromStory(session.fullStory);
  }
  session.draftEdited = false;
  transition(session, "STRUCTURED_DRAFT_REVIEW");
}

async function startQuestions(session: StorySession): Promise<void> {
  const result = await callStoryIntake(session, "initial_story");

  if (result.stage === "escalation") {
    failSafely(
      session,
      result.reviewReason ?? "The AI asked for a human review.",
    );
    return;
  }

  if (result.stage === "draft_ready" || result.stage === "lead_sheet_ready") {
    if (result.draft && draftHasContent(result.draft)) {
      applyAiDraft(session, result.draft, result.fullStory);
      return;
    }
    throw new SessionError(
      "The AI said the draft was ready but did not send any draft text. Nothing was saved.",
      502,
    );
  }

  const usable = result.followupQuestions.slice(0, MAX_TOTAL_QUESTIONS);
  if (usable.length === 0) {
    if (result.draft && draftHasContent(result.draft)) {
      applyAiDraft(session, result.draft, result.fullStory);
      return;
    }
    throw new SessionError(
      "The AI said the draft was ready but did not send any draft text. Nothing was saved.",
      502,
    );
  }
  session.questions = aiQuestionsToFollowUp(usable, 1);
  session.currentQuestionIndex = 0;
  transition(session, "FOLLOW_UP_ROUND_1");
}

async function finishQuestions(
  session: StorySession,
  known?: AiIntakeResult,
): Promise<void> {
  const round = currentRound(session);
  const formStage: AiFormStage =
    round === 2 ? "round2_answers" : "round1_answers";
  const result = known ?? (await callStoryIntake(session, formStage));

  if (result.draft && draftHasContent(result.draft)) {
    applyAiDraft(session, result.draft, result.fullStory);
    return;
  }
  session.aiLastError =
    "The AI did not send a readable draft. Nothing was saved. You can try again.";
  throw new SessionError(session.aiLastError, 502);
}

async function advanceAfterQuestion(session: StorySession): Promise<void> {
  const round = currentRound(session);
  if (round === null) return;

  const roundQuestions = session.questions.filter((q) => q.round === round);
  const answeredInRound = session.answers.filter(
    (a) => a.round === round,
  ).length;
  const totalAnswered = session.answers.length;

  // The question ceiling is enforced server-side regardless of what the AI
  // returns — the AI's output can never push the session past it.
  if (totalAnswered >= MAX_TOTAL_QUESTIONS) {
    await finishQuestions(session);
    return;
  }

  if (answeredInRound < roundQuestions.length) {
    session.currentQuestionIndex += 1;
    return;
  }

  if (round === 1) {
    const result = await callStoryIntake(session, "round1_answers");

    if (result.stage === "escalation") {
      failSafely(
        session,
        result.reviewReason ?? "The AI asked for a human review.",
      );
      return;
    }

    if (result.stage === "draft_ready" || result.stage === "lead_sheet_ready") {
      // The AI said the draft is ready after round 1, so do not force a
      // second round. Use the draft it just sent.
      await finishQuestions(session, result);
      return;
    }

    const remaining = MAX_TOTAL_QUESTIONS - totalAnswered;
    const usable = result.followupQuestions.slice(0, remaining);
    if (usable.length === 0) {
      // No usable questions came back, so use whatever draft the AI sent
      // rather than making another call.
      await finishQuestions(session, result);
      return;
    }
    session.questions = [
      ...session.questions,
      ...aiQuestionsToFollowUp(usable, 2),
    ];
    session.currentQuestionIndex = 0;
    transition(session, "FOLLOW_UP_ROUND_2");
    return;
  }

  await finishQuestions(session);
}

function requireState(
  session: StorySession,
  allowed: SessionState[],
): void {
  if (!allowed.includes(session.state)) {
    throw new SessionError(
      `This action is not available while the session is ${session.state}.`,
      409,
    );
  }
}

export function acknowledgeConsent(session: StorySession): void {
  requireState(session, ["CONSENT_PENDING"]);
  session.consent = {
    acknowledged: true,
    noticeVersion: CONSENT_NOTICE_VERSION,
    acknowledgedAt: now(),
  };
  log(session, "consent_acknowledged", CONSENT_NOTICE_VERSION);
  transition(session, "STORY_INTAKE");
}

export function setStoryText(session: StorySession, text: string): void {
  requireState(session, [
    "STORY_INTAKE",
    "IDENTIFIER_WARNING_REVIEW",
    "FOLLOW_UP_ROUND_1",
    "FOLLOW_UP_ROUND_2",
  ]);
  // Editing the story while follow-up questions are in progress restarts the
  // intake: the AI's earlier questions and any answers were about the old
  // text, so they no longer apply.
  if (session.state === "FOLLOW_UP_ROUND_1" || session.state === "FOLLOW_UP_ROUND_2") {
    session.questions = [];
    session.answers = [];
    session.currentQuestionIndex = 0;
    session.aiStage = null;
    session.aiRoundNumber = null;
    session.aiClosingMessage = null;
    log(session, "story_edited_after_followup");
    transition(session, "STORY_INTAKE");
  }
  session.storyText = text;
  session.warningAcknowledged = false;
}

export async function continueFromIntake(
  session: StorySession,
): Promise<void> {
  requireState(session, ["STORY_INTAKE"]);
  if (!session.storyText.trim()) {
    throw new SessionError("Write something before continuing.");
  }
  const matches = detectIdentifiers(session.storyText);
  session.identifierMatches = matches;
  session.warningAcknowledged = false;
  if (matches.length > 0) {
    transition(session, "IDENTIFIER_WARNING_REVIEW");
    log(session, "identifier_warning_shown", `${matches.length} match(es)`);
    return;
  }
  await startQuestions(session);
}

export function reviewWarnings(session: StorySession): void {
  requireState(session, ["IDENTIFIER_WARNING_REVIEW"]);
  transition(session, "STORY_INTAKE");
}

export async function continuePastWarnings(
  session: StorySession,
): Promise<void> {
  requireState(session, ["IDENTIFIER_WARNING_REVIEW"]);
  session.warningAcknowledged = true;
  log(session, "identifier_warning_continued");
  await startQuestions(session);
}

export async function answerQuestion(
  session: StorySession,
  answer: string,
): Promise<void> {
  const round = currentRound(session);
  if (round === null) {
    throw new SessionError("There is no question to answer right now.", 409);
  }
  if (!answer.trim()) {
    throw new SessionError("Write an answer, or skip the question.");
  }
  const question = session.questions[session.currentQuestionIndex];
  if (!question) {
    throw new SessionError("There is no question to answer right now.", 409);
  }
  if (session.answers.length >= MAX_TOTAL_QUESTIONS) {
    throw new SessionError(
      "You have reached the maximum of five questions. Nothing more will be asked.",
      409,
    );
  }
  session.answers.push({
    questionId: question.id,
    round,
    question: question.text,
    answer: answer.trim(),
    skipped: false,
  });
  log(session, "question_answered", question.id);
  await advanceAfterQuestion(session);
}

export async function skipQuestion(session: StorySession): Promise<void> {
  const round = currentRound(session);
  if (round === null) {
    throw new SessionError("There is no question to skip right now.", 409);
  }
  const question = session.questions[session.currentQuestionIndex];
  if (!question) {
    throw new SessionError("There is no question to skip right now.", 409);
  }
  if (session.answers.length >= MAX_TOTAL_QUESTIONS) {
    throw new SessionError(
      "You have reached the maximum of five questions. Nothing more will be asked.",
      409,
    );
  }
  session.answers.push({
    questionId: question.id,
    round,
    question: question.text,
    answer: null,
    skipped: true,
  });
  log(session, "question_skipped", question.id);
  await advanceAfterQuestion(session);
}

export function updateFullStory(session: StorySession, value: string): void {
  requireState(session, ["STRUCTURED_DRAFT_REVIEW"]);
  session.fullStory = value;
  session.draftEdited = true;
}

export function setPrivacyChoices(
  session: StorySession,
  input: {
    locationChoice?: LocationChoice;
    contactPreference?: ContactPreference;
    contactInfo?: string | null;
  },
): void {
  requireState(session, [
    "STRUCTURED_DRAFT_REVIEW",
    "DECISION_PENDING",
    "SHARE_CONFIRMATION",
  ]);

  if (input.locationChoice) {
    session.locationChoice = input.locationChoice;
  }

  if (input.contactPreference) {
    session.contactPreference = input.contactPreference;
    session.contactInfo =
      input.contactPreference === "share_contact"
        ? input.contactInfo?.trim() || null
        : null;
  }

  log(session, "privacy_choices_updated");
}

export function goToDecision(session: StorySession): void {
  requireState(session, ["STRUCTURED_DRAFT_REVIEW"]);
  transition(session, "DECISION_PENDING");
}

export function keepPrivate(session: StorySession): void {
  requireState(session, ["DECISION_PENDING", "SHARE_CONFIRMATION"]);
  session.decision = {
    decision: "private",
    confirmedAt: now(),
    shareConfirmed: false,
  };
  log(session, "decision_private");
  transition(session, "PRIVATE_RETAINED");
}

export function openShareConfirmation(session: StorySession): void {
  requireState(session, ["DECISION_PENDING"]);
  transition(session, "SHARE_CONFIRMATION");
}

export async function confirmShare(session: StorySession): Promise<void> {
  requireState(session, ["SHARE_CONFIRMATION"]);
  session.decision = {
    decision: "shared",
    confirmedAt: now(),
    shareConfirmed: true,
  };
  // The lead sheet is derived from the storyteller's approved unified
  // narrative rather than the five internal sections.
  session.leadSheet = buildMockLeadSheet({
    orientation: session.fullStory,
    complication: "",
    response: "",
    resolution: "",
    reflection: "",
  });
  log(session, "decision_shared");
  transition(session, "LEAD_SHARED");

  // Identifiers are never stripped automatically. The full story is only
  // altered here when the storyteller explicitly chose to generalise their
  // location during the draft review step.
  const feedBody =
    session.locationChoice === "generalize"
      ? generalizeLocations(session.fullStory, detectIdentifiers(session.fullStory))
      : session.fullStory;

  await addFeedStory({
    title: session.aiDraftTitle?.trim() ? session.aiDraftTitle : "Untitled story",
    body: feedBody,
    isAnonymous: session.contactPreference !== "share_contact",
    contactRequested: session.contactPreference === "share_contact",
    contactInfo: session.contactInfo,
  });
}

export function pauseSession(session: StorySession): void {
  if (!isPausable(session.state)) {
    throw new SessionError("This session cannot be paused right now.", 409);
  }
  session.stateBeforePause = session.state;
  session.state = "PAUSED";
  log(session, "session_paused", session.stateBeforePause);
}

export function resumeSession(session: StorySession): void {
  requireState(session, ["PAUSED"]);
  const previous = session.stateBeforePause;
  if (!previous) {
    throw new SessionError("There is nothing to resume.", 409);
  }
  session.state = previous;
  session.stateBeforePause = null;
  log(session, "session_resumed", previous);
}

export function endSession(session: StorySession): void {
  session.state = "ENDED";
  log(session, "session_ended");
}

export function discardSession(session: StorySession): void {
  session.state = "DISCARDED";
  log(session, "session_discarded");
}

export function failSafely(session: StorySession, reason: string): void {
  session.state = "FAILED_SAFELY";
  log(session, "failed_safely", reason);
}
