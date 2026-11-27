/**
 * Newsroom access code, stored as a salted scrypt hash in the encrypted
 * database rather than in an environment file.
 *
 * On first use — or on any install that predates this table — the hash is
 * created from the code currently configured in the environment, and from
 * then on the database hash is authoritative. The code itself is never
 * written to the database, never returned by an API, and never logged.
 */

import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { getStore } from "@/lib/server/db";
import { MIN_NEWSROOM_CODE_LENGTH } from "@/lib/session/types";

export { MIN_NEWSROOM_CODE_LENGTH };

const HASH_KEY = "newsroom_code_hash";
const CHANGED_AT_KEY = "newsroom_code_changed_at";
const SCRYPT_OPTIONS = { N: 1 << 14, maxmem: 64 * 1024 * 1024 } as const;

function envCode(): string {
  return (
    process.env.NEWSROOM_PIN?.trim() ||
    process.env.NEXT_PUBLIC_NEWSROOM_PIN?.trim() ||
    "SIKIKA2026"
  );
}

function hashCode(code: string): string {
  const salt = randomBytes(16);
  const derived = scryptSync(code, salt, 32, SCRYPT_OPTIONS);
  return `scrypt$${salt.toString("base64")}$${derived.toString("base64")}`;
}

function matchesHash(code: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const salt = Buffer.from(parts[1], "base64");
  const expected = Buffer.from(parts[2], "base64");
  if (expected.length === 0) return false;
  const derived = scryptSync(code, salt, expected.length, SCRYPT_OPTIONS);
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

/** Creates the database hash from the environment code the first time it is
 *  needed. A no-op once a hash exists, so later changes are never undone by
 *  a restart. */
export function ensureNewsroomCodeHash(): void {
  const store = getStore();
  if (store.getMeta(HASH_KEY)) return;
  store.setMeta(HASH_KEY, hashCode(envCode()));
}

export function isCorrectNewsroomCode(candidate: string): boolean {
  ensureNewsroomCodeHash();
  const stored = getStore().getMeta(HASH_KEY);
  if (!stored) return false;
  return matchesHash(candidate.trim(), stored);
}

export function setNewsroomCode(code: string): string {
  const store = getStore();
  const changedAt = new Date().toISOString();
  store.setMeta(HASH_KEY, hashCode(code));
  store.setMeta(CHANGED_AT_KEY, changedAt);
  return changedAt;
}

/** Date and time of the last change only — no code, no story content. */
export function newsroomCodeChangedAt(): string | null {
  return getStore().getMeta(CHANGED_AT_KEY);
}
