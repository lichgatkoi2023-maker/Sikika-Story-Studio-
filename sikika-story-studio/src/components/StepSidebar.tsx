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

  return (
    <nav
      aria-label="Story progress"
      className="hidden shrink-0 lg:flex lg:w-56 lg:flex-col lg:justify-between"
    >
      <ol className="space-y-0">
        {STEPS.map((step, index) => {
          const isComplete = step.n < activeStep;
          const isActive = step.n === activeStep;
          const isLast = index === STEPS.length - 1;

          return (
            <li key={step.n} className="relative flex gap-3 pb-8 last:pb-0">
              {!isLast ? (
                <span
                  aria-hidden="true"
                  className="absolute left-[15px] top-8 h-full w-px"
                  style={{
                    backgroundColor: isComplete
                      ? "var(--sikika-teal)"
                      : "#d9dde1",
                  }}
                />
              ) : null}

              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                style={
                  isComplete || isActive
                    ? {
                        backgroundColor: "var(--sikika-teal)",
                        color: "#ffffff",
                      }
                    : {
                        backgroundColor: "#e9ebee",
                        color: "#8b929a",
                      }
                }
              >
                {isComplete ? (
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 10.5l3.5 3.5L16 5.5"
                      stroke="#ffffff"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  step.n
                )}
              </span>

              <span
                className="pt-1 text-sm font-semibold"
                style={{
                  color: isActive
                    ? "var(--sikika-navy)"
                    : isComplete
                      ? "#374151"
                      : "#9aa1a9",
                }}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="mt-8 border-t border-stone-200 pt-4">
        <p className="text-xs text-stone-500">You decide what to share.</p>
      </div>
    </nav>
  );
}
