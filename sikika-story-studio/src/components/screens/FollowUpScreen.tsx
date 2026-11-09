"use client";

import { useState } from "react";
import { useSessionStore } from "@/lib/session/store";
import { MAX_TOTAL_QUESTIONS } from "@/lib/session/machine";

export function FollowUpScreen() {
  const state = useSessionStore((s) => s.state);
  const storyText = useSessionStore((s) => s.storyText);
  const questions = useSessionStore((s) => s.questions);
  const answers = useSessionStore((s) => s.answers);
  const currentQuestionIndex = useSessionStore((s) => s.currentQuestionIndex);
  const answerQuestion = useSessionStore((s) => s.answerQuestion);
  const skipQuestion = useSessionStore((s) => s.skipQuestion);
  const setStoryText = useSessionStore((s) => s.setStoryText);
  const continueFromIntake = useSessionStore((s) => s.continueFromIntake);
  const busy = useSessionStore((s) => s.busy);

  const [draftAnswer, setDraftAnswer] = useState("");
  const [editingStory, setEditingStory] = useState(false);

  const round = state === "FOLLOW_UP_ROUND_2" ? 2 : 1;
  const question = questions[currentQuestionIndex];
  const answeredCount = answers.length;

  function submitAnswer() {
    if (!draftAnswer.trim()) return;
    void answerQuestion(draftAnswer.trim());
    setDraftAnswer("");
  }

  function skip() {
    void skipQuestion();
    setDraftAnswer("");
  }

  return (
    <section aria-labelledby="followup-heading">
      <h1
        id="followup-heading"
        className="text-3xl font-bold tracking-tight"
        style={{ color: "var(--sikika-navy)" }}
      >
        Tell your story, at your pace
      </h1>
      <p className="mt-2 text-base text-stone-600">
        The AI helps clarify your words. You can skip any question.
      </p>

      <div
        className="mt-6 rounded-xl border p-5"
        style={{ backgroundColor: "var(--sikika-mint)", borderColor: "#cfe6db" }}
      >
        <p
          className="text-sm font-bold"
          style={{ color: "var(--sikika-teal-dark)" }}
        >
          Your story
        </p>
        {editingStory ? (
          <div className="mt-2">
            <textarea
              value={storyText}
              onChange={(event) => setStoryText(event.target.value)}
              rows={5}
              className="w-full resize-y rounded-lg border border-stone-300 bg-white p-3 text-base leading-relaxed text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ outlineColor: "var(--sikika-teal)" }}
            />
            <button
              type="button"
              onClick={() => {
                setEditingStory(false);
                void continueFromIntake();
              }}
              className="mt-2 rounded-lg px-4 py-2 text-sm font-semibold text-white"
              style={{ backgroundColor: "var(--sikika-teal-dark)" }}
            >
              Save changes
            </button>
          </div>
        ) : (
          <p className="mt-1 whitespace-pre-wrap text-base leading-relaxed text-stone-800">
            {storyText}
          </p>
        )}
      </div>

      {!question ? (
        <p className="mt-6 text-sm text-stone-700">
          No further questions. Your draft is being arranged from what you
          wrote.
        </p>
      ) : (
        <>
          <p className="mt-6 text-sm text-stone-500">
            Round {round} of 2 &middot; Question {answeredCount + 1} of{" "}
            {MAX_TOTAL_QUESTIONS} maximum.
          </p>

          <div
            className="mt-4 rounded-xl border-2 bg-white p-5"
            style={{ borderColor: "var(--sikika-border-teal)" }}
          >
            <p
              className="text-sm font-bold"
              style={{ color: "var(--sikika-teal-dark)" }}
            >
              AI-suggested follow-up
            </p>
            <p className="mt-1 text-sm leading-relaxed text-stone-500">
              Written by the AI from your story. You can skip it.
            </p>
            <p
              className="mt-1 text-lg font-semibold"
              style={{ color: "var(--sikika-navy)" }}
            >
              {question.text}
            </p>
          </div>

          <textarea
            id="followup-answer"
            aria-label="Your answer"
            value={draftAnswer}
            onChange={(event) => setDraftAnswer(event.target.value)}
            rows={4}
            placeholder="Type your answer here..."
            className="mt-4 w-full resize-y rounded-lg border border-stone-300 bg-white p-4 text-base leading-relaxed text-stone-900 placeholder:text-stone-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ outlineColor: "var(--sikika-teal)" }}
          />

          <div className="mt-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-sm font-medium">
              <button
                type="button"
                onClick={skip}
                disabled={busy}
                className="underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                style={{ color: "var(--sikika-teal-dark)" }}
              >
                Skip question
              </button>
              <span className="text-stone-300">|</span>
              <button
                type="button"
                onClick={() => setEditingStory(true)}
                disabled={busy}
                className="underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                style={{ color: "var(--sikika-teal-dark)" }}
              >
                Edit my story
              </button>
            </div>

            <button
              type="button"
              onClick={submitAnswer}
              disabled={!draftAnswer.trim() || busy}
              className="shrink-0 rounded-lg px-6 py-3 text-sm font-semibold text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
              style={{ backgroundColor: "var(--sikika-teal-dark)" }}
            >
              {busy ? "Saving..." : "Continue"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
