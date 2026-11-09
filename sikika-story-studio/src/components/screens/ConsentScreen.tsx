"use client";

import { useState } from "react";
import { useSessionStore } from "@/lib/session/store";
import { CONSENT_NOTICE_VERSION } from "@/lib/session/types";

const POINTS = [
  {
    title: "AI helps organise, it does not write your story",
    body: "An AI assistant can help arrange the words you give it. It is not a journalist, a therapist, an investigator, or a fact-checker. It will not decide whether your story matters.",
  },
  {
    title: "Your story is private by default",
    body: "Nothing is shared with anyone unless you deliberately choose to share it, and then you will be asked to confirm a second time.",
  },
  {
    title: "You can skip, pause, or stop at any time",
    body: "Every question can be skipped. You can pause or end the session whenever you want, without giving a reason.",
  },
  {
    title: "Nothing is published automatically",
    body: "This tool cannot publish your story. It has no public feed and no publish button.",
  },
  {
    title: "Identifier warnings are limited",
    body: "The app will warn you about details that might identify you or someone else, such as phone numbers, addresses, or camp Zones and blocks. These warnings are an aid only. They cannot guarantee anonymity, and details combined together can still identify a person.",
  },
  {
    title: "No text is sent to the AI before you agree",
    body: "Your writing stays in this browser until you actively acknowledge this notice.",
  },
];

const PURPOSE_POINTS = [
  "This tool guides you to write down what is happening in your community.",
  "You are always in full control: you can answer or skip any questions.",
  "You will review your complete story draft before making any decision to keep it private or share it as a story lead with SIKIKA journalists.",
  "This is not an emergency response service. Submissions are reviewed as story leads and do not guarantee an immediate radio broadcast.",
];

export function ConsentScreen() {
  const acknowledgeConsent = useSessionStore((s) => s.acknowledgeConsent);
  const endSession = useSessionStore((s) => s.endSession);
  const [checked, setChecked] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);

  const canBegin = checked && ageConfirmed;

  return (
    <section aria-labelledby="consent-heading">
      <h1
        id="consent-heading"
        className="text-2xl font-bold tracking-tight text-[var(--sikika-navy)]"
      >
        Welcome to Sikika Story Studio
      </h1>
      <p className="mt-2 text-base font-medium text-stone-800">
        A safe, private space to shape your story for SIKIKA Community Radio.
      </p>

      <ul className="mt-4 space-y-2">
        {PURPOSE_POINTS.map((point) => (
          <li
            key={point}
            className="flex gap-2 text-sm leading-relaxed text-stone-700"
          >
            <span aria-hidden="true">&bull;</span>
            <span>{point}</span>
          </li>
        ))}
      </ul>

      <ul className="mt-6 space-y-4">
        {POINTS.map((point) => (
          <li
            key={point.title}
            className="rounded-lg border border-stone-200 bg-white p-4"
          >
            <h2 className="text-sm font-semibold text-[var(--sikika-navy)]">
              {point.title}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-stone-700">
              {point.body}
            </p>
          </li>
        ))}
      </ul>

      <div className="mt-6 rounded-lg border border-stone-300 bg-white p-4">
        <label className="flex items-start gap-3 text-sm text-stone-800">
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) => setChecked(event.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 rounded border-stone-400 accent-[var(--sikika-teal)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
          />
          <span className="leading-relaxed">
            I have read and understood this notice. I understand that identifier
            warnings are limited and do not guarantee anonymity, and that I can
            skip questions, pause, or end this session at any time.
          </span>
        </label>
        <p className="mt-3 text-xs text-stone-500">
          Notice version: {CONSENT_NOTICE_VERSION}
        </p>
      </div>

      <div className="mt-4 rounded-lg border-2 border-stone-900 bg-white p-4">
        <label className="flex items-start gap-3 text-sm text-stone-800">
          <input
            type="checkbox"
            checked={ageConfirmed}
            onChange={(event) => setAgeConfirmed(event.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 rounded border-stone-400 accent-[var(--sikika-teal)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
          />
          <span className="font-semibold leading-relaxed">
            I confirm that I am 18 years of age or older.
          </span>
        </label>
        <p className="mt-3 text-xs leading-relaxed text-stone-600">
          If you are under 18, please speak directly with a trusted teacher,
          parent, or community guardian.
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          disabled={!canBegin}
          onClick={() => void acknowledgeConsent()}
          className="rounded-md bg-[var(--sikika-teal-dark)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
        >
          Begin My Story
        </button>
        <button
          type="button"
          onClick={() => void endSession()}
          className="rounded-md border border-stone-300 bg-white px-5 py-3 text-sm font-medium text-stone-700 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        >
          Cancel / Exit
        </button>
      </div>

      {!canBegin ? (
        <p className="mt-3 text-xs text-stone-600">
          &quot;Begin My Story&quot; becomes available once you tick both
          boxes above.
        </p>
      ) : null}
    </section>
  );
}
