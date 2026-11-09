"use client";

import { useEffect, useRef, useState } from "react";
import { useSessionStore } from "@/lib/session/store";
import { isPausable } from "@/lib/session/machine";

const INACTIVITY_MS = 2 * 60 * 1000;

export function InactivityNotice() {
  const state = useSessionStore((s) => s.state);
  const [showNotice, setShowNotice] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isPausable(state)) return;

    function reset() {
      setShowNotice(false);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setShowNotice(true), INACTIVITY_MS);
    }

    reset();
    const events: Array<keyof WindowEventMap> = [
      "keydown",
      "pointerdown",
      "input",
      "scroll",
    ];
    events.forEach((event) => window.addEventListener(event, reset));

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      events.forEach((event) => window.removeEventListener(event, reset));
    };
  }, [state]);

  if (!isPausable(state) || !showNotice) return null;

  return (
    <div
      role="status"
      className="mb-4 rounded-lg border p-4 text-sm text-stone-700"
      style={{ backgroundColor: "var(--sikika-mint)", borderColor: "#cfe6db" }}
    >
      <p className="font-medium text-[var(--sikika-navy)]">Still with us?</p>
      <p className="mt-1 leading-relaxed">
        You can take as long as you need. Nothing is being sent anywhere while
        you are away, and nothing will be shared unless you choose it.
      </p>
      <button
        type="button"
        onClick={() => setShowNotice(false)}
        className="mt-3 rounded-md border px-3 py-2 text-xs font-medium hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{ borderColor: "var(--sikika-border-teal)", outlineColor: "var(--sikika-teal)" }}
      >
        I am still here
      </button>
    </div>
  );
}
