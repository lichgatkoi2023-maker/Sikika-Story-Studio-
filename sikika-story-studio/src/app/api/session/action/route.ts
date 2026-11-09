import { NextResponse } from "next/server";
import { readSessionId } from "@/lib/server/sessionCookie";
import { getSession, saveSession } from "@/lib/server/sessionStore";
import {
  SessionError,
  acknowledgeConsent,
  answerQuestion,
  confirmShare,
  continueFromIntake,
  continuePastWarnings,
  discardSession,
  endSession,
  goToDecision,
  keepPrivate,
  openShareConfirmation,
  pauseSession,
  resumeSession,
  reviewWarnings,
  setPrivacyChoices,
  setStoryText,
  skipQuestion,
  updateFullStory,
} from "@/lib/server/sessionEngine";
import type {
  ContactPreference,
  LocationChoice,
  StorySession,
} from "@/lib/session/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Action =
  | "acknowledge_consent"
  | "set_story_text"
  | "continue_from_intake"
  | "review_warnings"
  | "continue_past_warnings"
  | "answer_question"
  | "skip_question"
  | "update_full_story"
  | "set_privacy_choices"
  | "go_to_decision"
  | "keep_private"
  | "open_share_confirmation"
  | "confirm_share"
  | "pause"
  | "resume"
  | "end"
  | "discard";

const ACTIONS: Action[] = [
  "acknowledge_consent",
  "set_story_text",
  "continue_from_intake",
  "review_warnings",
  "continue_past_warnings",
  "answer_question",
  "skip_question",
  "update_full_story",
  "set_privacy_choices",
  "go_to_decision",
  "keep_private",
  "open_share_confirmation",
  "confirm_share",
  "pause",
  "resume",
  "end",
  "discard",
];

async function applyAction(
  session: StorySession,
  action: Action,
  payload: Record<string, unknown>,
): Promise<void> {
  switch (action) {
    case "acknowledge_consent":
      acknowledgeConsent(session);
      return;
    case "set_story_text": {
      const text = payload.text;
      if (typeof text !== "string") {
        throw new SessionError("A text value is required.");
      }
      setStoryText(session, text);
      return;
    }
    case "continue_from_intake":
      await continueFromIntake(session);
      return;
    case "review_warnings":
      reviewWarnings(session);
      return;
    case "continue_past_warnings":
      await continuePastWarnings(session);
      return;
    case "answer_question": {
      const answer = payload.answer;
      if (typeof answer !== "string") {
        throw new SessionError("An answer value is required.");
      }
      await answerQuestion(session, answer);
      return;
    }
    case "skip_question":
      await skipQuestion(session);
      return;
    case "update_full_story": {
      const text = payload.text;
      if (typeof text !== "string") {
        throw new SessionError("The story text is required.");
      }
      updateFullStory(session, text);
      return;
    }
    case "set_privacy_choices": {
      const { locationChoice, contactPreference, contactInfo } = payload;
      if (
        locationChoice !== undefined &&
        locationChoice !== "keep" &&
        locationChoice !== "generalize"
      ) {
        throw new SessionError("Invalid location choice.");
      }
      if (
        contactPreference !== undefined &&
        contactPreference !== "share_contact" &&
        contactPreference !== "anonymous"
      ) {
        throw new SessionError("Invalid contact preference.");
      }
      if (contactInfo !== undefined && typeof contactInfo !== "string") {
        throw new SessionError("Contact info must be text.");
      }
      setPrivacyChoices(session, {
        locationChoice: locationChoice as LocationChoice | undefined,
        contactPreference: contactPreference as ContactPreference | undefined,
        contactInfo: contactInfo as string | undefined,
      });
      return;
    }
    case "go_to_decision":
      goToDecision(session);
      return;
    case "keep_private":
      keepPrivate(session);
      return;
    case "open_share_confirmation":
      openShareConfirmation(session);
      return;
    case "confirm_share":
      await confirmShare(session);
      return;
    case "pause":
      pauseSession(session);
      return;
    case "resume":
      resumeSession(session);
      return;
    case "end":
      endSession(session);
      return;
    case "discard":
      discardSession(session);
      return;
  }
}

export async function POST(request: Request) {
  const id = await readSessionId();
  if (!id) {
    return NextResponse.json(
      { error: "No active session. Start a new session first." },
      { status: 401 },
    );
  }

  const session = await getSession(id);
  if (!session) {
    return NextResponse.json(
      { error: "No active session. Start a new session first." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { action, payload } = (body ?? {}) as {
    action?: unknown;
    payload?: unknown;
  };

  if (typeof action !== "string" || !ACTIONS.includes(action as Action)) {
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  }

  const safePayload =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : {};

  try {
    await applyAction(session, action as Action, safePayload);
  } catch (error) {
    if (error instanceof SessionError) {
      // The engine may have mutated the session before failing (for example
      // aiLastError was set), so persist it before responding.
      await saveSession(id, session);
      return NextResponse.json(
        { error: error.message, session },
        { status: error.status },
      );
    }
    return NextResponse.json(
      {
        error:
          "Something went wrong, so the session stopped instead of continuing with an incomplete result.",
        session,
      },
      { status: 500 },
    );
  }

  await saveSession(id, session);

  return NextResponse.json({ session }, { status: 200 });
}
