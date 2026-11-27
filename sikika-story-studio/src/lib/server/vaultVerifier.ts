/**
 * Server-side second check for a private-story password change.
 *
 * The private vault itself never leaves the browser: the stories are
 * encrypted on the device with a key derived from the storyteller's
 * password, and the server cannot read them. What the server can do is hold
 * a slow, salted hash of the password for each vault id and require it to
 * match before it hands out a short-lived, single-use ticket. The browser
 * still has to decrypt the vault with the current password before it can
 * re-encrypt it, so a ticket alone changes nothing.
 *
 * The hash is stored in the encrypted database's meta table. It is a
 * password hash, never the password, and it cannot be used to decrypt a
 * story.
 */

import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { getStore } from "@/lib/server/db";

const TICKET_TTL_MS = 2 * 60 * 1000;
const SCRYPT_OPTIONS = { N: 1 << 14, maxmem: 64 * 1024 * 1024 } as const;
const VAULT_ID_PATTERN = /^[a-f0-9]{16,64}$/;

export type VaultTicket = {
  vaultId: string;
  sessionId: string;
  expiresAt: number;
  bootstrap: boolean;
};

const globalRef = globalThis as unknown as {
  __sikikaVaultTickets: Map<string, VaultTicket> | undefined;
};

function tickets(): Map<string, VaultTicket> {
  if (!globalRef.__sikikaVaultTickets) {
    globalRef.__sikikaVaultTickets = new Map();
  }
  return globalRef.__sikikaVaultTickets;
}

function sweep(now: number): void {
  for (const [ticket, entry] of tickets()) {
    if (entry.expiresAt <= now) tickets().delete(ticket);
  }
}

export function isValidVaultId(value: unknown): value is string {
  return typeof value === "string" && VAULT_ID_PATTERN.test(value);
}

function verifierKey(vaultId: string): string {
  return `vault_verifier:${vaultId}`;
}

function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const derived = scryptSync(password, salt, 32, SCRYPT_OPTIONS);
  return `scrypt$${salt.toString("base64")}$${derived.toString("base64")}`;
}

function matchesHash(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const salt = Buffer.from(parts[1], "base64");
  const expected = Buffer.from(parts[2], "base64");
  if (expected.length === 0) return false;
  const derived = scryptSync(password, salt, expected.length, SCRYPT_OPTIONS);
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

export function hasVaultVerifier(vaultId: string): boolean {
  return getStore().getMeta(verifierKey(vaultId)) !== null;
}

export function verifyVaultPassword(
  vaultId: string,
  password: string,
): boolean {
  const stored = getStore().getMeta(verifierKey(vaultId));
  if (!stored) return false;
  return matchesHash(password, stored);
}

export function storeVaultVerifier(vaultId: string, password: string): void {
  getStore().setMeta(verifierKey(vaultId), hashPassword(password));
}

export function issueVaultTicket(
  vaultId: string,
  sessionId: string,
  bootstrap: boolean,
): string {
  const now = Date.now();
  sweep(now);
  const ticket = randomBytes(32).toString("base64url");
  tickets().set(ticket, {
    vaultId,
    sessionId,
    expiresAt: now + TICKET_TTL_MS,
    bootstrap,
  });
  return ticket;
}

/** Single use: a ticket is deleted whether or not it matched. */
export function consumeVaultTicket(
  ticket: string,
  vaultId: string,
  sessionId: string,
): boolean {
  const now = Date.now();
  sweep(now);
  const entry = tickets().get(ticket);
  if (!entry) return false;
  tickets().delete(ticket);
  if (entry.expiresAt <= now) return false;
  return entry.vaultId === vaultId && entry.sessionId === sessionId;
}
