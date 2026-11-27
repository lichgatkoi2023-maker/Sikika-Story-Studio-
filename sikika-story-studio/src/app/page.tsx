"use client";

import { useEffect } from "react";
import { SessionChrome } from "@/components/SessionChrome";
import { StoryFlow } from "@/components/StoryFlow";
import { ErrorNotice } from "@/components/ErrorNotice";
import { AutoLockManager } from "@/components/AutoLockManager";
import { InactivityNotice } from "@/components/InactivityNotice";
import { useSessionStore } from "@/lib/session/store";

export default function Home() {
  const hydrate = useSessionStore((s) => s.hydrate);
  const hydrated = useSessionStore((s) => s.hydrated);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  if (!hydrated) {
    return (
      <SessionChrome>
        <div
          role="status"
          className="animate-fade-in rounded-2xl border border-stone-200/80 bg-white p-8"
          style={{ boxShadow: "var(--sikika-shadow-sm)" }}
        >
          <div className="flex items-center gap-3">
            <span
              className="h-9 w-9 animate-spin rounded-full border-2 border-stone-200"
              style={{ borderTopColor: "var(--sikika-teal)" }}
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-stone-600">
              Opening your workspace...
            </p>
          </div>
          <div className="mt-6 space-y-3" aria-hidden="true">
            <div className="h-3 w-2/3 animate-pulse rounded-full bg-stone-100" />
            <div className="h-3 w-1/2 animate-pulse rounded-full bg-stone-100" />
            <div className="h-3 w-3/5 animate-pulse rounded-full bg-stone-100" />
          </div>
        </div>
      </SessionChrome>
    );
  }

  return (
    <SessionChrome>
      <AutoLockManager />
      <ErrorNotice />
      <InactivityNotice />
      <StoryFlow />
    </SessionChrome>
  );
}
