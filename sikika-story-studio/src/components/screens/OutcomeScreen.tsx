"use client";

import { useSessionStore } from "@/lib/session/store";

export function OutcomeScreen() {
  const state = useSessionStore((s) => s.state);
  const fullStory = useSessionStore((s) => s.fullStory);
  const aiDraftTitle = useSessionStore((s) => s.aiDraftTitle);
  const decision = useSessionStore((s) => s.decision);
  const leadSheet = useSessionStore((s) => s.leadSheet);
  const lastError = useSessionStore((s) => s.lastError);
  const aiLastError = useSessionStore((s) => s.aiLastError);
  const resume = useSessionStore((s) => s.resume);
  const reset = useSessionStore((s) => s.reset);

  const copy: Record<string, { title: string; body: string }> = {
    PRIVATE_RETAINED: {
      title: "Your story is private",
      body: "Nothing was shared and nothing was published. Your draft stays with you. You can come back and change this decision later.",
    },
    LEAD_SHARED: {
      title: "Lead sheet shared",
      body: "A short, sanitised lead sheet was marked for verified journalists. It carries the label \"Unverified Story Lead — Requires Independent Reporting.\" Your private draft was not shared.",
    },
    PAUSED: {
      title: "Session paused",
      body: "Your work is saved where you left it. Nothing has been sent anywhere. You can pick this up whenever you are ready.",
    },
    ENDED: {
      title: "Session ended",
      body: "You ended this session. Nothing was shared and nothing was published.",
    },
    DISCARDED: {
      title: "Story discarded",
      body: "Your story was discarded. Nothing was shared and nothing was published.",
    },
    FAILED_SAFELY: {
      title: "We could not complete that step",
      body: "Something went wrong, so the session stopped instead of continuing with an incomplete result. Nothing was shared and nothing was published.",
    },
  };

  const current = copy[state] ?? {
    title: "Session closed",
    body: "This session is no longer active.",
  };

  const showDraft = state === "PRIVATE_RETAINED" || state === "PAUSED";

  return (
    <section aria-labelledby="outcome-heading">
      <h1
        id="outcome-heading"
        className="text-2xl font-bold tracking-tight text-[var(--sikika-navy)]"
      >
        {current.title}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-stone-700">
        {current.body}
      </p>

      {state === "FAILED_SAFELY" && (lastError || aiLastError) ? (
        <p className="mt-3 rounded-lg border border-stone-300 bg-white p-4 text-sm text-stone-700">
          {lastError ?? aiLastError}
        </p>
      ) : null}

      {state === "LEAD_SHARED" && leadSheet ? (
        <div className="mt-6">
          <p className="text-xs font-medium uppercase tracking-wide text-stone-500">
            Demo only — journalist prototype view (read-only)
          </p>
          <div className="mt-2 rounded-lg border-2 border-stone-900 bg-white p-5">
            <p className="text-sm font-bold text-stone-900">
              {leadSheet.label}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-stone-600">
              {leadSheet.aiAssistedNote}
            </p>

            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                Topic
              </p>
              <p className="mt-1 text-sm leading-relaxed text-stone-800">
                {leadSheet.topic}
              </p>
            </div>

            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                Summary
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-stone-800">
                {leadSheet.summary}
              </p>
            </div>

            {leadSheet.redactedCount > 0 ? (
              <p className="mt-4 text-xs text-stone-500">
                {leadSheet.redactedCount} likely identifying detail
                {leadSheet.redactedCount === 1 ? "" : "s"} removed from this
                preview. This is a heuristic and not a guarantee of anonymity.
              </p>
            ) : null}

            <p className="mt-4 text-xs text-stone-500">
              This is what a verified journalist would see if this lead were
              shared on the real platform. No contact details or private draft
              are included by default.
            </p>
          </div>
        </div>
      ) : null}

      {showDraft ? (
        <div className="mt-6 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--sikika-navy)]">
            Your draft as it stands
          </h2>
          <div className="rounded-lg border border-stone-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-[var(--sikika-navy)]">
              {aiDraftTitle || "Your story"}
            </h3>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-stone-800">
              {fullStory || "—"}
            </p>
          </div>
        </div>
      ) : null}

      {state === "PRIVATE_RETAINED" ? (
        <p className="mt-4 text-xs text-stone-500">
          Decision recorded: {decision.decision ?? "private"}
          {decision.confirmedAt ? ` at ${decision.confirmedAt}` : ""}
        </p>
      ) : null}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {state === "PAUSED" ? (
          <button
            type="button"
            onClick={() => void resume()}
            className="rounded-md bg-[var(--sikika-teal-dark)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
          >
            Resume where I left off
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => void reset()}
          className="rounded-md border border-stone-300 bg-white px-5 py-3 text-sm font-medium text-stone-700 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        >
          Start a new session
        </button>
      </div>
    </section>
  );
}
