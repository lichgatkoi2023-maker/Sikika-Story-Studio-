"use client";

import { useSessionStore } from "@/lib/session/store";
import { groupMatchesByCategory } from "@/lib/session/identifiers";

export function IdentifierWarningScreen() {
  const matches = useSessionStore((s) => s.identifierMatches);
  const aiIdentifiableInfoDetected = useSessionStore(
    (s) => s.aiIdentifiableInfoDetected,
  );
  const aiIdentifiableInfoNotes = useSessionStore(
    (s) => s.aiIdentifiableInfoNotes,
  );
  const reviewWarnings = useSessionStore((s) => s.reviewWarnings);
  const continuePastWarnings = useSessionStore((s) => s.continuePastWarnings);
  const pause = useSessionStore((s) => s.pause);
  const busy = useSessionStore((s) => s.busy);

  const grouped = groupMatchesByCategory(matches);

  return (
    <section aria-labelledby="warning-heading">
      <h1
        id="warning-heading"
        className="text-2xl font-bold tracking-tight text-[var(--sikika-navy)]"
      >
        Some details might identify someone
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-stone-700">
        We noticed details in your writing that could point to you or another
        person. Nothing has been changed or removed. You decide what happens
        next.
      </p>

      <div className="mt-4 rounded-lg border border-stone-400 bg-white p-4">
        <p className="text-sm font-semibold text-[var(--sikika-navy)]">
          This is a warning, not a guarantee
        </p>
        <p className="mt-1 text-sm leading-relaxed text-stone-700">
          These warnings are limited. They cannot guarantee anonymity. Even when
          a single detail is removed, several smaller details together can still
          identify a person — for example a role, a date, and a place.
        </p>
      </div>

      {aiIdentifiableInfoDetected ? (
        <div className="mt-4 rounded-lg border border-stone-400 bg-white p-4">
          <p className="text-sm font-semibold text-[var(--sikika-navy)]">
            The AI also noticed something
          </p>
          <p className="mt-1 text-sm leading-relaxed text-stone-700">
            {aiIdentifiableInfoNotes ??
              "The AI noticed a detail that could identify someone."}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-stone-700">
            Nothing has been removed or changed. Your words are sent exactly as
            you wrote them.
          </p>
        </div>
      ) : null}

      <ul className="mt-6 space-y-3">
        {grouped.map((group) => (
          <li
            key={group.category}
            className="rounded-lg border border-stone-200 bg-white p-4"
          >
            <h2 className="text-sm font-semibold text-[var(--sikika-navy)]">
              {group.label}
            </h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {group.values.map((value) => (
                <li
                  key={value}
                  className="rounded border border-stone-300 bg-stone-100 px-2 py-1 font-mono text-xs text-stone-800"
                >
                  {value}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      <div className="mt-6 rounded-lg border border-stone-200 bg-white p-4 text-sm leading-relaxed text-stone-700">
        <p className="font-medium text-[var(--sikika-navy)]">What you can do</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Go back and edit your writing yourself.</li>
          <li>
            Continue as it is. Your words will be sent exactly as you wrote them.
          </li>
          <li>Pause and come back later.</li>
        </ul>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => void reviewWarnings()}
          disabled={busy}
          className="rounded-md bg-[var(--sikika-teal-dark)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Go back and edit
        </button>
        <button
          type="button"
          onClick={() => void continuePastWarnings()}
          disabled={busy}
          className="rounded-md border border-stone-400 bg-white px-5 py-3 text-sm font-medium text-stone-800 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Saving..." : "Continue without changing anything"}
        </button>
        <button
          type="button"
          onClick={() => void pause()}
          disabled={busy}
          className="rounded-md border border-stone-300 bg-white px-5 py-3 text-sm font-medium text-stone-700 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Pause
        </button>
      </div>
    </section>
  );
}
