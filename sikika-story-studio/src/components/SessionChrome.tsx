"use client";

import { useSessionStore } from "@/lib/session/store";
import { isPausable } from "@/lib/session/machine";
import { StepSidebar } from "./StepSidebar";
import { InfoPanel } from "./InfoPanel";

export function SessionChrome({ children }: { children: React.ReactNode }) {
  const state = useSessionStore((s) => s.state);
  const busy = useSessionStore((s) => s.busy);
  const view = useSessionStore((s) => s.view);
  const setView = useSessionStore((s) => s.setView);
  const endSession = useSessionStore((s) => s.endSession);

  const showEnd = isPausable(state);

  return (
    <div
      className="flex min-h-dvh flex-col"
      style={{ backgroundColor: "var(--sikika-cream)", color: "#171f2b" }}
    >
      <header style={{ backgroundColor: "var(--sikika-navy)" }}>
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-6 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path
                  d="M4 5h16a1 1 0 011 1v9a1 1 0 01-1 1H9l-4 4v-4H4a1 1 0 01-1-1V6a1 1 0 011-1z"
                  stroke="#ffffff"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <p className="truncate text-lg font-bold text-white">
              Sikika Story Studio
            </p>
            
          </div>
          {showEnd ? (
            <button
              type="button"
              onClick={() => void endSession()}
              disabled={busy}
              className="shrink-0 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              End session
            </button>
          ) : null}
        </div>
        <nav aria-label="Main" className="border-t border-white/10">
          <div className="mx-auto flex w-full max-w-6xl gap-6 px-6">
            <button
              type="button"
              onClick={() => setView("story")}
              aria-current={view === "story" ? "page" : undefined}
              className={`border-b-2 px-1 py-2.5 text-sm font-medium transition-colors ${
                view === "story"
                  ? "border-[var(--sikika-teal)] text-white"
                  : "border-transparent text-white/70 hover:text-white"
              }`}
            >
              Your story
            </button>
            <button
              type="button"
              onClick={() => setView("feed")}
              aria-current={view === "feed" ? "page" : undefined}
              className={`border-b-2 px-1 py-2.5 text-sm font-medium transition-colors ${
                view === "feed"
                  ? "border-[var(--sikika-teal)] text-white"
                  : "border-transparent text-white/70 hover:text-white"
              }`}
            >
              Community Stories Feed
            </button>
            <button
              type="button"
              onClick={() => setView("private")}
              aria-current={view === "private" ? "page" : undefined}
              className={`border-b-2 px-1 py-2.5 text-sm font-medium transition-colors ${
                view === "private"
                  ? "border-[var(--sikika-teal)] text-white"
                  : "border-transparent text-white/70 hover:text-white"
              }`}
            >
              My Private Stories
            </button>
          </div>
        </nav>
        {busy ? (
          <p
            role="status"
            className="flex items-center justify-center gap-2 border-t border-white/10 px-6 py-2 text-center text-sm font-medium text-white"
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

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start">
          <StepSidebar state={state} />
          <div className="min-w-0 flex-1">{children}</div>
          <InfoPanel />
        </div>
      </main>

      <footer className="border-t border-stone-200 px-6 py-4">
        <p className="mx-auto max-w-6xl text-xs leading-relaxed text-stone-500">
          Nothing here is published automatically.
        </p>
      </footer>
    </div>
  );
}
