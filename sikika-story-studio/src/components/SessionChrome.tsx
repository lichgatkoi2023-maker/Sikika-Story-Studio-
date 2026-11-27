"use client";

import { useSessionStore } from "@/lib/session/store";
import { isPausable } from "@/lib/session/machine";
import { StepSidebar } from "./StepSidebar";
import { InfoPanel } from "./InfoPanel";

const VIEWS = [
  { id: "story", label: "Your story" },
  { id: "feed", label: "Community feed" },
  { id: "private", label: "Private stories" },
] as const;

export function SessionChrome({ children }: { children: React.ReactNode }) {
  const state = useSessionStore((s) => s.state);
  const busy = useSessionStore((s) => s.busy);
  const view = useSessionStore((s) => s.view);
  const setView = useSessionStore((s) => s.setView);
  const endSession = useSessionStore((s) => s.endSession);

  const showEnd = isPausable(state);
  const activeIndex = Math.max(
    0,
    VIEWS.findIndex((item) => item.id === view),
  );

  return (
    <div
      className="flex min-h-dvh flex-col"
      style={{ backgroundColor: "var(--sikika-cream)", color: "#171f2b" }}
    >
      <header
        className="sticky top-0 z-40 border-b border-white/10 backdrop-blur-xl"
        style={{
          background:
            "linear-gradient(135deg, var(--sikika-navy) 0%, #17364a 55%, var(--sikika-teal-dark) 100%)",
        }}
      >
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="animate-ring flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15 transition-transform duration-500 hover:scale-105"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                <path
                  d="M4 5h16a1 1 0 011 1v9a1 1 0 01-1 1H9l-4 4v-4H4a1 1 0 01-1-1V6a1 1 0 011-1z"
                  stroke="#ffffff"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div className="min-w-0">
              <p className="truncate text-base font-bold leading-tight text-white sm:text-lg">
                Sikika Story Studio
              </p>
              <p className="hidden truncate text-xs text-white/60 sm:block">
                Your story, in your words
              </p>
            </div>
          </div>

          {showEnd ? (
            <button
              type="button"
              onClick={() => void endSession()}
              disabled={busy}
              className="shrink-0 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-60 sm:px-4 sm:text-sm"
            >
              End session
            </button>
          ) : null}
        </div>

        <nav aria-label="Main" className="px-4 pb-3 sm:px-6">
          <div className="mx-auto w-full max-w-6xl">
            <div
              className="relative grid grid-cols-3 rounded-xl bg-black/20 p-1"
              role="tablist"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-lg bg-white shadow-sm transition-transform duration-500"
                style={{
                  transform: `translateX(${activeIndex * 100}%)`,
                  transitionTimingFunction: "var(--sikika-ease)",
                }}
              />
              {VIEWS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={view === item.id}
                  aria-current={view === item.id ? "page" : undefined}
                  onClick={() => setView(item.id)}
                  className={`relative z-10 truncate rounded-lg px-2 py-2 text-xs font-semibold transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:text-sm ${
                    view === item.id
                      ? "text-[var(--sikika-navy)]"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </nav>

        <div
          aria-hidden="true"
          className="h-0.5 origin-left"
          style={{
            background:
              "linear-gradient(90deg, var(--sikika-border-teal), transparent)",
            transform: `scaleX(${(activeIndex + 1) / VIEWS.length})`,
            transition: "transform 0.5s var(--sikika-ease)",
          }}
        />

        {busy ? (
          <p
            role="status"
            className="animate-fade-in flex items-center justify-center gap-2 border-t border-white/10 px-6 py-2 text-center text-xs font-medium text-white sm:text-sm"
            style={{ backgroundColor: "var(--sikika-teal-dark)" }}
          >
            <svg
              className="h-4 w-4 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="12"
                cy="12"
                r="9"
                stroke="currentColor"
                strokeWidth="3"
                strokeOpacity="0.3"
              />
              <path
                d="M21 12a9 9 0 00-9-9"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            Saving your story, please wait...
          </p>
        ) : null}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
          <StepSidebar state={state} />
          <div key={view} className="animate-fade-up min-w-0 flex-1">
            {children}
          </div>
          <InfoPanel />
        </div>
      </main>

      <footer className="border-t border-stone-200/80 px-4 py-4 sm:px-6">
        <p className="mx-auto flex max-w-6xl items-center gap-2 text-xs text-stone-500">
          <span
            aria-hidden="true"
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: "var(--sikika-border-teal)" }}
          />
          Nothing here is published automatically.
        </p>
      </footer>
    </div>
  );
}
