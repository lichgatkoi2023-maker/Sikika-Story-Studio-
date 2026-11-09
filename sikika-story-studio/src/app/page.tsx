"use client";

import { useEffect } from "react";
import { SessionChrome } from "@/components/SessionChrome";
import { StoryFlow } from "@/components/StoryFlow";
import { ErrorNotice } from "@/components/ErrorNotice";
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
        <p role="status" className="text-sm text-stone-600">
          Opening your workspace…
        </p>
      </SessionChrome>
    );
  }

  return (
    <SessionChrome>
      <ErrorNotice />
      <InactivityNotice />
      <StoryFlow />
    </SessionChrome>
  );
}
