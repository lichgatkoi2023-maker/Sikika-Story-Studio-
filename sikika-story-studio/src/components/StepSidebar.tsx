"use client";

import type { SessionState } from "@/lib/session/types";

const STEPS = [
  { n: 1, label: "Consent" },
  { n: 2, label: "Your story" },
  { n: 3, label: "Follow-up" },
  { n: 4, label: "Review draft" },
  { n: 5, label: "Next steps" },
] as const;

function stepForState(state: SessionState): number {
  switch (state) {
    case "CONSENT_PENDING":
      return 1;
    case "STORY_INTAKE":
    case "IDENTIFIER_WARNING_REVIEW":
      return 2;
    case "FOLLOW_UP_ROUND_1":
    case "FOLLOW_UP_ROUND_2":
      return 3;
    case "STRUCTURED_DRAFT_REVIEW":
      return 4;
    default:
      return 5;
  }
}

export function StepSidebar({ state }: { state: SessionState }) {
  const activeStep = stepForState(state);
  const progress = (activeStep - 1) / (STEPS.length - 1);

  return (
    <nav
      aria-label="Story progress"
      className="hidden shrink-0 lg:flex lg:w-52 lg:flex-col"
    >
      <div
        className="rounded-xl border border-stone-200/80 bg-white p-4"
        style={{ boxShadow: "var(--sikika-shadow-sm)" }}
      >
        <div className="flex items-baseline justify-between">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
            Progress
          </p>
          <p className="text-xs font-semibold text-[var(--sikika-teal)]">
            {activeStep}/{STEPS.length}
          </p>
        </div>

        <div className="mt-2 h-1 overflow-hidden rounded-full bg-stone-200">
          <div
            className="h-full origin-left rounded-full"
            style={{
              background:
                "linear-gradient(90deg, var(--sikika-teal), var(--sikika-border-teal))",
              transform: `scaleX(${Math.max(progress, 0.04)})`,
              transition: "transform 0.6s var(--sikika-ease)",
            }}
          />
        </div>

        <ol className="mt-4 space-y-0">
          {STEPS.map((step, index) => {
            const isComplete = step.n < activeStep;
            const isActive = step.n === activeStep;
            const isLast = index === STEPS.length - 1;

            return (
              <li key={step.n} className="relative flex gap-3 pb-5 last:pb-0">
                {!isLast ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-[11px] top-6 h-full w-px transition-colors duration-500"
                    style={{
                      backgroundColor: isComplete
                        ? "var(--sikika-border-teal)"
                        : "#e2e5e9",
                    }}
                  />
                ) : null}

                <span
                  aria-hidden="true"
                  className="relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-all duration-500"
                  style={
                    isComplete || isActive
                      ? {
                          backgroundColor: "var(--sikika-teal)",
                          color: "#ffffff",
                          boxShadow: isActive
                            ? "0 0 0 4px var(--sikika-teal-light)"
                            : "none",
                        }
                      : {
                          backgroundColor: "#eef0f2",
                          color: "#9aa1a9",
                        }
                  }
                >
                  {isComplete ? (
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      className="h-3 w-3"
                      aria-hidden="true"
                    >
                      <path
                        d="M4 10.5l3.5 3.5L16 5.5"
                        stroke="#ffffff"
                        strokeWidth={2.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    step.n
                  )}
                </span>

                <span
                  className="pt-0.5 text-sm transition-colors duration-500"
                  style={{
                    color: isActive
                      ? "var(--sikika-navy)"
                      : isComplete
                        ? "#4b5563"
                        : "#9aa1a9",
                    fontWeight: isActive ? 600 : 500,
                  }}
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <p className="mt-3 px-1 text-xs leading-relaxed text-stone-500">
        You decide what to share.
      </p>
    </nav>
  );
}
