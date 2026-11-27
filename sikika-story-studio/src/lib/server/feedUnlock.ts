import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { SERVER_LOCK_SECONDS } from "@/lib/session/autoLock";
import { isCorrectNewsroomCode } from "@/lib/server/newsroomCode";

export const FEED_UNLOCK_COOKIE = "sikika_feed_unlock";

export { isCorrectNewsroomCode };

const globalRef = globalThis as unknown as {
  __sikikaFeedUnlocks: Map<string, number> | undefined;
};

function unlocks(): Map<string, number> {
  if (!globalRef.__sikikaFeedUnlocks) {
    globalRef.__sikikaFeedUnlocks = new Map();
  }
  return globalRef.__sikikaFeedUnlocks;
}

function sweep(now: number): void {
  for (const [token, expiresAt] of unlocks()) {
    if (expiresAt <= now) unlocks().delete(token);
  }
}

async function writeCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(FEED_UNLOCK_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SERVER_LOCK_SECONDS,
  });
}

export async function startFeedUnlock(): Promise<void> {
  const now = Date.now();
  sweep(now);
  const token = randomBytes(32).toString("base64url");
  unlocks().set(token, now + SERVER_LOCK_SECONDS * 1000);
  await writeCookie(token);
}

/** True when the caller holds a live unlock; extends it when `refresh`. */
export async function hasFeedUnlock(refresh: boolean): Promise<boolean> {
  const store = await cookies();
  const token = store.get(FEED_UNLOCK_COOKIE)?.value;
  if (!token) return false;
  const now = Date.now();
  const expiresAt = unlocks().get(token);
  if (!expiresAt || expiresAt <= now) {
    unlocks().delete(token);
    return false;
  }
  if (refresh) {
    unlocks().set(token, now + SERVER_LOCK_SECONDS * 1000);
    await writeCookie(token);
  }
  return true;
}

/** The caller's own unlock token, or null when it holds none. */
export async function currentFeedToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(FEED_UNLOCK_COOKIE)?.value ?? null;
}

/**
 * Ends every newsroom unlock except the caller's own, so anyone who knew the
 * previous code is logged out while the person who changed it stays in.
 */
export async function revokeOtherFeedUnlocks(
  keepToken: string | null,
): Promise<number> {
  const now = Date.now();
  sweep(now);
  let revoked = 0;
  for (const token of Array.from(unlocks().keys())) {
    if (token !== keepToken) {
      unlocks().delete(token);
      revoked += 1;
    }
  }
  return revoked;
}

export async function endFeedUnlock(): Promise<void> {
  const store = await cookies();
  const token = store.get(FEED_UNLOCK_COOKIE)?.value;
  if (token) unlocks().delete(token);
  store.delete(FEED_UNLOCK_COOKIE);
}
