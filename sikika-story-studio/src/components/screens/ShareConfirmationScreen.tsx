"use client";

import { useState } from "react";
import { useSessionStore } from "@/lib/session/store";

export function ShareConfirmationScreen() {
  const confirmShare = useSessionStore((s) => s.confirmShare);
  const keepPrivate = useSessionStore((s) => s.keepPrivate);
  const [checked, setChecked] = useState(false);

  return (
    <section aria-labelledby="share-heading">
      <p className="text-xs font-medium uppercase tracking-wide text-stone-500">
        Confirmation required
      </p>
      <h1
        id="share-heading"
        className="text-2xl font-bold tracking-tight text-[var(--sikika-navy)]"
      >
        Confirm that you want to share a lead
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-stone-700">
        This is the second and final confirmation. Nothing has been sent yet.
      </p>

      <div className="mt-6 rounded-lg border border-stone-400 bg-white p-5">
        <p className="text-sm font-semibold text-[var(--sikika-navy)]">
          What will be sent
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-stone-700">
          <li>A short lead sheet based on your story.</li>
          <li>
            The label: &ldquo;Unverified Story Lead — Requires Independent
            Reporting.&rdquo;
          </li>
          <li>A note that it is AI-assisted and not editorially verified.</li>
        </ul>
        <p className="mt-4 text-sm font-semibold text-[var(--sikika-navy)]">
          What will not be sent
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-stone-700">
          <li>Your private draft.</li>
          <li>Your name or contact details, unless you add them yourself.</li>
          <li>Any promise that a journalist will report on it.</li>
        </ul>
      </div>

      <div className="mt-4 rounded-lg border border-stone-200 bg-white p-4 text-sm leading-relaxed text-stone-700">
        <p className="font-medium text-[var(--sikika-navy)]">Before you decide</p>
        <p className="mt-1">
          Sharing a lead does not guarantee that anyone will follow it up, and it
          does not guarantee your anonymity. If you are unsure, keeping it
          private is a complete and valid outcome.
        </p>
      </div>

      <div className="mt-6 rounded-lg border border-stone-300 bg-white p-4">
        <label className="flex items-start gap-3 text-sm text-stone-800">
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) => setChecked(event.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 rounded border-stone-400 accent-[var(--sikika-teal)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
          />
          <span className="leading-relaxed">
            Yes, I want to share an unverified lead sheet with verified
            journalists. I understand this is separate from my private draft.
          </span>
        </label>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          disabled={!checked}
          onClick={() => void confirmShare()}
          className="rounded-md bg-[var(--sikika-teal-dark)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
        >
          Share the lead sheet
        </button>
        <button
          type="button"
          onClick={() => void keepPrivate()}
          className="rounded-md border border-stone-400 bg-white px-5 py-3 text-sm font-medium text-stone-800 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        >
          No — keep it private instead
        </button>
      </div>
    </section>
  );
}
