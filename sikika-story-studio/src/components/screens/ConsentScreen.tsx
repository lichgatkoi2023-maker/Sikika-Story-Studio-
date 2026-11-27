"use client";

import { useState } from "react";
import { useSessionStore } from "@/lib/session/store";
import { CONSENT_NOTICE_VERSION } from "@/lib/session/types";

const POINTS = [
  {
    title: "AI organises, you write",
    body: "It arranges your words. It is not a journalist, therapist or fact-checker.",
  },
  {
    title: "Private by default",
    body: "Nothing is shared unless you choose to, and you confirm twice.",
  },
  {
    title: "Skip, pause, stop",
    body: "Every question can be skipped. End anytime, no reason needed.",
  },
  {
    title: "Nothing auto-publishes",
    body: "No public feed and no publish button.",
  },
  {
    title: "Warnings are limited",
    body: "We flag phone numbers, addresses and camp zones. That cannot guarantee anonymity.",
  },
  {
    title: "Nothing sent before you agree",
    body: "Your writing stays in this browser until you acknowledge this notice.",
  },
];

const PURPOSE_POINTS = [
  "Guided writing for SIKIKA Community Radio",
  "Answer or skip any question",
  "Review your full draft first",
  "Not an emergency service",
];

export function ConsentScreen() {
  const acknowledgeConsent = useSessionStore((s) => s.acknowledgeConsent);
  const endSession = useSessionStore((s) => s.endSession);
  const [checked, setChecked] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);

  const canBegin = checked && ageConfirmed;

  return (
    <section aria-labelledby="consent-heading">
      <div
        className="animate-fade-up relative overflow-hidden rounded-2xl px-5 py-7 sm:px-8 sm:py-10"
        style={{
          background:
            "linear-gradient(135deg, var(--sikika-navy) 0%, #17364a 60%, var(--sikika-teal-dark) 100%)",
          boxShadow: "var(--sikika-shadow-lg)",
        }}
      >
        <span
          aria-hidden="true"
          className="animate-float pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full opacity-20"
          style={{
            background:
              "radial-gradient(circle, var(--sikika-border-teal), transparent 70%)",
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-10 h-48 w-48 rounded-full opacity-10"
          style={{
            background:
              "radial-gradient(circle, #ffffff, transparent 70%)",
          }}
        />

        <p className="relative text-xs font-semibold uppercase tracking-[0.18em] text-[var(--sikika-border-teal)]">
          SIKIKA Community Radio
        </p>
        <h1
          id="consent-heading"
          className="relative mt-2 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl"
        >
          Your story, in your words.
        </h1>
        <p className="relative mt-3 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
          A private space to shape what you want to say. You stay in control of
          every step.
        </p>

        <ul className="relative mt-5 flex flex-wrap gap-2">
          {PURPOSE_POINTS.map((point, index) => (
            <li
              key={point}
              className={`animate-scale-in delay-${index + 1} rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90 ring-1 ring-white/15`}
            >
              {point}
            </li>
          ))}
        </ul>
      </div>

      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {POINTS.map((point, index) => (
          <li
            key={point.title}
            className={`sikika-card animate-fade-up delay-${index + 1} rounded-xl border border-stone-200/80 bg-white p-4`}
            style={{ boxShadow: "var(--sikika-shadow-sm)" }}
          >
            <div className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: "var(--sikika-teal-light)" }}
              >
                <svg viewBox="0 0 20 20" fill="none" className="h-3 w-3">
                  <path
                    d="M4 10.5l3.5 3.5L16 5.5"
                    stroke="var(--sikika-teal)"
                    strokeWidth={2.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-[var(--sikika-navy)]">
                  {point.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-stone-600">
                  {point.body}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div
        className="animate-fade-up delay-4 mt-5 rounded-xl border border-stone-200/80 bg-white p-4 sm:p-5"
        style={{ boxShadow: "var(--sikika-shadow-sm)" }}
      >
        <label className="flex cursor-pointer items-start gap-3 text-sm text-stone-800">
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

        <label className="mt-4 flex cursor-pointer items-start gap-3 border-t border-stone-200 pt-4 text-sm text-stone-800">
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

        <p className="mt-3 text-xs leading-relaxed text-stone-500">
          Under 18? Please speak with a trusted teacher, parent or guardian.
          Notice version {CONSENT_NOTICE_VERSION}.
        </p>
      </div>

      <div className="animate-fade-up delay-5 mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          disabled={!canBegin}
          onClick={() => void acknowledgeConsent()}
          className="sikika-sheen rounded-xl bg-[var(--sikika-teal-dark)] px-6 py-3.5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600 disabled:hover:translate-y-0 disabled:hover:shadow-none"
        >
          Begin my story
        </button>
        <button
          type="button"
          onClick={() => void endSession()}
          className="rounded-xl border border-stone-300 bg-white px-6 py-3.5 text-sm font-medium text-stone-700 transition-all duration-300 hover:-translate-y-0.5 hover:bg-stone-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sikika-teal)]"
        >
          Cancel / exit
        </button>
        {!canBegin ? (
          <p className="text-xs text-stone-500 sm:ml-1">
            Tick both boxes to continue.
          </p>
        ) : null}
      </div>
    </section>
  );
}
