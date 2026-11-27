"use client";

import { create } from "zustand";
import {
  CONSENT_NOTICE_VERSION,
  type ContactPreference,
  type DraftSections,
  type FeedStory,
  type LocationChoice,
  type StorySession,
} from "./types";

const EMPTY_DRAFT: DraftSections = {
  orientation: "",
  complication: "",
  response: "",
  resolution: "",
  reflection: "",
};

function emptySession(): StorySession {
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

type SessionStore = StorySession & {
  lastError: string | null;
  hydrated: boolean;
  busy: boolean;
  view: "story" | "feed" | "private";
  feed: FeedStory[];
  feedLoaded: boolean;
  feedUnlocked: boolean;
  feedAutoLocked: boolean;
  hydrate: () => Promise<void>;
  acknowledgeConsent: () => Promise<void>;
  setStoryText: (text: string) => void;
  continueFromIntake: () => Promise<void>;
  reviewWarnings: () => Promise<void>;
  continuePastWarnings: () => Promise<void>;
  answerQuestion: (answer: string) => Promise<void>;
  skipQuestion: () => Promise<void>;
  updateFullStory: (text: string) => void;
  setPrivacyChoices: (choices: {
    locationChoice?: LocationChoice;
    contactPreference?: ContactPreference;
    contactInfo?: string;
  }) => Promise<void>;
  goToDecision: () => Promise<void>;
  keepPrivate: () => Promise<void>;
  openShareConfirmation: () => Promise<void>;
  confirmShare: () => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  endSession: () => Promise<void>;
  discardSession: () => Promise<void>;
  setView: (view: "story" | "feed" | "private") => void;
  loadFeed: () => Promise<void>;
  unlockFeed: (code: string) => Promise<boolean>;
  lockFeed: (options?: { auto?: boolean }) => void;
  changeNewsroomCode: (input: {
    currentCode: string;
    newCode: string;
    confirmCode: string;
  }) => Promise<{
    ok: boolean;
    error: string | null;
    retryAfterSeconds?: number;
  }>;
  newsroomCodeDraft: NewsroomCodeDraft | null;
  newsroomCodeDraftInterrupted: boolean;
  setNewsroomCodeDraft: (draft: NewsroomCodeDraft) => void;
  clearNewsroomCodeDraft: () => void;
  reset: () => Promise<void>;
};

export type NewsroomCodeDraft = {
  currentCode: string;
  newCode: string;
  confirmCode: string;
};

async function postAction(
  action: string,
  payload?: Record<string, unknown>,
): Promise<{ session: StorySession | null; error: string | null }> {
  try {
    const response = await fetch("/api/session/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload }),
    });

    const data = (await response.json().catch(() => null)) as
      | { session?: StorySession; error?: string }
      | null;

    if (!response.ok) {
      return {
        session: data?.session ?? null,
        error: data?.error ?? "That step could not be completed.",
      };
    }

    return { session: data?.session ?? null, error: null };
  } catch {
    return {
      session: null,
      error:
        "We could not reach the server, so nothing was changed. Check your connection and try again.",
    };
  }
}

export const useSessionStore = create<SessionStore>((set, get) => {
  async function run(
    action: string,
    payload?: Record<string, unknown>,
  ): Promise<void> {
    set({ busy: true });
    const { session, error } = await postAction(action, payload);
    set({
      busy: false,
      lastError: error,
      ...(session ?? {}),
    });
  }

  return {
    ...emptySession(),
    lastError: null,
    hydrated: false,
    busy: false,
    view: "story",
    feed: [],
    feedLoaded: false,
    feedUnlocked: false,
    feedAutoLocked: false,
    newsroomCodeDraft: null,
    newsroomCodeDraftInterrupted: false,

    hydrate: async () => {
      try {
        const response = await fetch("/api/session/current", {
          cache: "no-store",
        });
        const data = (await response.json()) as {
          session: StorySession | null;
        };
        if (data.session) {
          set({ ...data.session, hydrated: true, lastError: null });
          return;
        }
      } catch {
        set({
          hydrated: true,
          lastError:
            "We could not reach the server. Nothing has been sent anywhere.",
        });
        return;
      }

      // No session yet: create one so the browser holds a signed cookie
      // before the first action is attempted.
      try {
        const created = await fetch("/api/session", { method: "POST" });
        const data = (await created.json()) as { session: StorySession };
        set({ ...data.session, hydrated: true, lastError: null });
      } catch {
        set({
          hydrated: true,
          lastError:
            "We could not start a session. Check your connection and try again.",
        });
      }
    },

    acknowledgeConsent: () => run("acknowledge_consent"),

    setStoryText: (text) => {
      set({ storyText: text, warningAcknowledged: false });
      void postAction("set_story_text", { text }).then(({ session, error }) => {
        if (session) set({ ...session });
        if (error) set({ lastError: error });
      });
    },

    continueFromIntake: () => run("continue_from_intake"),
    reviewWarnings: () => run("review_warnings"),
    continuePastWarnings: () => run("continue_past_warnings"),
    answerQuestion: (answer) => run("answer_question", { answer }),
    skipQuestion: () => run("skip_question"),

    updateFullStory: (text) => {
      set({ fullStory: text, draftEdited: true });
      void postAction("update_full_story", { text }).then(({ session, error }) => {
        if (session) set({ ...session });
        if (error) set({ lastError: error });
      });
    },

    setPrivacyChoices: (choices) => run("set_privacy_choices", choices),

    goToDecision: () => run("go_to_decision"),
    keepPrivate: () => run("keep_private"),
    openShareConfirmation: () => run("open_share_confirmation"),
    confirmShare: () => run("confirm_share"),
    pause: () => run("pause"),
    resume: () => run("resume"),
    endSession: () => run("end"),
    discardSession: () => run("discard"),

    setView: (view) => set({ view }),

    loadFeed: async () => {
      try {
        const response = await fetch("/api/feed", { cache: "no-store" });
        if (response.status === 401) {
          set({
            feed: [],
            feedLoaded: false,
            feedUnlocked: false,
            feedAutoLocked: true,
          });
          return;
        }
        if (!response.ok) {
          set({
            feedLoaded: true,
            lastError:
              "We could not load the community feed. Nothing has been lost.",
          });
          return;
        }
        const data = (await response.json()) as { stories?: FeedStory[] };
        set({ feed: data.stories ?? [], feedLoaded: true });
      } catch {
        set({
          feedLoaded: true,
          lastError:
            "We could not load the community feed. Nothing has been lost.",
        });
      }
    },

    unlockFeed: async (code) => {
      try {
        const response = await fetch("/api/feed/unlock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        });
        if (!response.ok) return false;
        set({ feedUnlocked: true, feedAutoLocked: false });
        return true;
      } catch {
        return false;
      }
    },

    lockFeed: (options) => {
      const wasUnlocked = get().feedUnlocked;
      const draft = get().newsroomCodeDraft;
      set({
        feed: [],
        feedLoaded: false,
        feedUnlocked: false,
        feedAutoLocked: Boolean(options?.auto && wasUnlocked),
        newsroomCodeDraftInterrupted: Boolean(draft),
      });
      void fetch("/api/feed/lock", { method: "POST", keepalive: true }).catch(
        () => undefined,
      );
    },

    changeNewsroomCode: async (input) => {
      try {
        const response = await fetch("/api/feed/change-code", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await response.json().catch(() => null)) as
          | { error?: string; retryAfterSeconds?: number; locked?: boolean }
          | null;

        if (response.status === 401 && data?.locked) {
          set({
            feed: [],
            feedLoaded: false,
            feedUnlocked: false,
            feedAutoLocked: true,
          });
        }

        if (!response.ok) {
          return {
            ok: false,
            error: data?.error ?? "That code could not be changed.",
            retryAfterSeconds: data?.retryAfterSeconds,
          };
        }

        set({
          newsroomCodeDraft: null,
          newsroomCodeDraftInterrupted: false,
        });
        return { ok: true, error: null };
      } catch {
        return {
          ok: false,
          error:
            "We could not reach the server, so the code was not changed.",
        };
      }
    },

    setNewsroomCodeDraft: (draft) => set({ newsroomCodeDraft: draft }),

    clearNewsroomCodeDraft: () =>
      set({ newsroomCodeDraft: null, newsroomCodeDraftInterrupted: false }),

    reset: async () => {
      set({ busy: true });
      try {
        const response = await fetch("/api/session", { method: "POST" });
        const data = (await response.json()) as { session: StorySession };
        set({ ...data.session, busy: false, lastError: null, hydrated: true });
      } catch {
        set({
          ...emptySession(),
          busy: false,
          hydrated: true,
          lastError:
            "We could not start a new session. Check your connection and try again.",
        });
      }
    },
  };
});
