"use client";

import { useEffect } from "react";
import { AUTO_LOCK_SECONDS } from "@/lib/session/autoLock";
import { lockVault, useVaultState } from "@/lib/session/privateStories";
import { useSessionStore } from "@/lib/session/store";

const ACTIVITY_EVENTS: Array<keyof WindowEventMap> = [
  "mousemove",
  "mousedown",
  "keydown",
  "touchstart",
  "scroll",
  "wheel",
];

const SERVER_REFRESH_MS = 5000;

export function AutoLockManager() {
  const feedUnlocked = useSessionStore((s) => s.feedUnlocked);
  const lockFeed = useSessionStore((s) => s.lockFeed);
  const { unlocked: vaultUnlocked } = useVaultState();
  const anyUnlocked = feedUnlocked || vaultUnlocked;

  useEffect(() => {
    void fetch("/api/feed/lock", { method: "POST", keepalive: true }).catch(
      () => undefined,
    );
    const endServerSession = () => {
      navigator.sendBeacon("/api/feed/lock");
    };
    window.addEventListener("pagehide", endServerSession);
    return () => window.removeEventListener("pagehide", endServerSession);
  }, []);

  useEffect(() => {
    if (!anyUnlocked) return;

    const limitMs = AUTO_LOCK_SECONDS * 1000;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let awaySince: number | null = null;
    let lastServerRefresh = 0;

    function lockEverything() {
      if (useSessionStore.getState().feedUnlocked) lockFeed({ auto: true });
      lockVault({ auto: true });
    }

    function arm() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(lockEverything, limitMs);
    }

    function isAway() {
      return document.hidden || !document.hasFocus();
    }

    function refreshServer() {
      const now = Date.now();
      if (!useSessionStore.getState().feedUnlocked) return;
      if (now - lastServerRefresh < SERVER_REFRESH_MS) return;
      lastServerRefresh = now;
      void fetch("/api/feed/touch", { method: "POST" })
        .then((response) => {
          if (response.status === 401) lockFeed({ auto: true });
        })
        .catch(() => undefined);
    }

    function onActivity() {
      if (isAway()) return;
      arm();
      refreshServer();
    }

    function onLeave() {
      if (awaySince === null) awaySince = Date.now();
    }

    function onReturn() {
      if (isAway()) return;
      const since = awaySince;
      awaySince = null;
      if (since !== null && Date.now() - since >= limitMs) {
        lockEverything();
        return;
      }
      onActivity();
    }

    function onVisibility() {
      if (document.hidden) onLeave();
      else onReturn();
    }

    if (isAway()) onLeave();
    arm();
    ACTIVITY_EVENTS.forEach((name) =>
      window.addEventListener(name, onActivity, { passive: true }),
    );
    window.addEventListener("blur", onLeave);
    window.addEventListener("focus", onReturn);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      if (timer) clearTimeout(timer);
      ACTIVITY_EVENTS.forEach((name) =>
        window.removeEventListener(name, onActivity),
      );
      window.removeEventListener("blur", onLeave);
      window.removeEventListener("focus", onReturn);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [anyUnlocked, lockFeed]);

  return null;
}
