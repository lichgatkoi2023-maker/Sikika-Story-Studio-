"use client";

import { useSessionStore } from "@/lib/session/store";

export function ErrorNotice() {
  const lastError = useSessionStore((s) => s.lastError);
  if (!lastError) return null;

  return (
    <div
      role="alert"
      className="mb-4 rounded-lg border-2 bg-white p-4 text-sm"
      style={{ borderColor: "#c0392b" }}
    >
      <p className="font-semibold text-[var(--sikika-navy)]">
        Something needs your attention
      </p>
      <p className="mt-1 leading-relaxed text-stone-700">{lastError}</p>
    </div>
  );
}
