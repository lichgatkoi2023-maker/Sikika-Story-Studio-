/**
 * Client-only, per-device store for stories a user chose to "Keep Private".
 *
 * The vault is gated by a password the storyteller creates themselves. The
 * password is never stored in plain text — only a salted SHA-256 hash is
 * kept, so it cannot be recovered if forgotten. There is deliberately no
 * password-reset flow: recovering it would mean the app (or anyone with
 * access to the storage) could read private stories without the password.
 *
 * The stories themselves are encrypted in browser storage with a key derived
 * from the password. The key and the readable stories exist only in memory
 * while the vault is unlocked; locking (or refreshing the page) discards them.
 */

import { useSyncExternalStore } from "react";

export type PrivateStory = {
  id: string;
  title: string;
  fullStory: string;
  createdAt: string;
  updatedAt: string;
  sharedAt: string | null;
};

/** One person's vault. `salt` and the ciphertext are unique to this entry, so
 *  two people who happen to choose the same password still get different keys. */
type StoredVaultEntry = {
  username: string;
  vaultId: string;
  salt: string;
  iv: string;
  data: string;
  createdAt: string;
  updatedAt: string;
};

/** Every vault on this device, keyed by the normalised username. */
type VaultMap = {
  version: 2;
  vaults: Record<string, StoredVaultEntry>;
};

/** The pre-username single-vault format. Read-only: never written again. */
type LegacyVault = {
  vaultId?: string;
  salt: string;
  passwordHash: string;
  iv?: string;
  data?: string;
  stories?: PrivateStory[];
};

type VaultSnapshot = { unlocked: boolean; autoLocked: boolean };

const STORAGE_KEY = "sikika_private_stories_v2";
const LEGACY_STORAGE_KEY = "sikika_private_stories_v1";
const EPOCH_KEY = "sikika_private_stories_epoch";
const CHANNEL_NAME = "sikika_private_stories";
export const MIN_PASSWORD_LENGTH = 4;
export const MIN_CHANGE_PASSWORD_LENGTH = 8;
export const MAX_USERNAME_LENGTH = 40;
export const CHANGE_PASSWORD_WARNING =
  "If you lose your new password, it cannot be recovered. Anyone who knows it can open this story.";
export const CHANGE_PASSWORD_SUCCESS =
  "Your password was changed. The old password no longer works.";
export const CHANGE_PASSWORD_INTERRUPTED =
  "Your stories were locked while you were filling this in. What you typed was kept on this device only, and nothing was changed yet.";

let memory: {
  username: string;
  key: CryptoKey;
  stories: PrivateStory[];
} | null = null;
let snapshot: VaultSnapshot = { unlocked: false, autoLocked: false };
const listeners = new Set<() => void>();
const pendingEdits = new Map<string, string>();
let writeChain: Promise<void> = Promise.resolve();

// Unlock attempts are counted per username in memory only. This slows casual
// guessing at a shared device; it cannot stop an offline attack on a stolen
// blob, which is what the key derivation is for.
const unlockAttempts = new Map<string, { failures: number; blockedUntil: number }>();
const FREE_UNLOCK_ATTEMPTS = 3;
const UNLOCK_DELAY_MS = 1000;
const MAX_UNLOCK_DELAY_MS = 30_000;

export type ChangePasswordDraft = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

// Held in memory only — never in browser storage — so a password being typed
// survives an auto-lock without ever being written to disk.
let changeDraft: ChangePasswordDraft | null = null;
let changeDraftInterrupted = false;
let failNextWrite = false;

function emit(next: VaultSnapshot): void {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const SERVER_SNAPSHOT: VaultSnapshot = { unlocked: false, autoLocked: false };

export function useVaultState(): VaultSnapshot {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => SERVER_SNAPSHOT,
  );
}

export function isVaultUnlocked(): boolean {
  return memory !== null;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return bytesToHex(new Uint8Array(digest));
}

function randomSalt(): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
}

function newVaultId(): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
}

async function deriveKey(password: string, salt: string): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: new TextEncoder().encode(`${salt}:vault-key`),
      iterations: 200_000,
      hash: "SHA-256",
    },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

async function encryptStories(
  key: CryptoKey,
  json: string,
): Promise<{ iv: string; data: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(json),
  );
  return { iv: toBase64(iv), data: toBase64(new Uint8Array(cipher)) };
}

async function decryptStories(
  key: CryptoKey,
  iv: string,
  data: string,
): Promise<PrivateStory[]> {
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(iv) },
    key,
    fromBase64(data),
  );
  return JSON.parse(new TextDecoder().decode(plain)) as PrivateStory[];
}

/** Trim, normalise and case-fold a username so "Amina" and " amina " resolve
 *  to the same vault. Non-Latin scripts are kept as they are. */
export function normaliseUsername(username: string): string {
  return username.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

export function isValidUsername(username: string): boolean {
  const normalised = normaliseUsername(username);
  return normalised.length > 0 && normalised.length <= MAX_USERNAME_LENGTH;
}

function emptyVaultMap(): VaultMap {
  return { version: 2, vaults: {} };
}

function loadVaultMap(): VaultMap {
  if (typeof window === "undefined") return emptyVaultMap();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyVaultMap();
    const parsed = JSON.parse(raw) as VaultMap;
    if (!parsed || parsed.version !== 2 || typeof parsed.vaults !== "object") {
      return emptyVaultMap();
    }
    return parsed;
  } catch {
    return emptyVaultMap();
  }
}

function saveVaultMap(map: VaultMap): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
}

/** The pre-username vault, if this device still has one. Read-only. */
function loadLegacyVault(): LegacyVault | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LegacyVault;
  } catch {
    return null;
  }
}

export function hasLegacyVault(): boolean {
  return loadLegacyVault() !== null;
}

/** How many vaults exist on this device. The names themselves are never
 *  listed, because a list would reveal who has a vault here. */
export function vaultCount(): number {
  return Object.keys(loadVaultMap().vaults).length;
}

export function hasVault(): boolean {
  return vaultCount() > 0 || hasLegacyVault();
}

export function hasVaultFor(username: string): boolean {
  const key = normaliseUsername(username);
  if (!key) return false;
  return loadVaultMap().vaults[key] !== undefined;
}

export function currentUsername(): string | null {
  return memory?.username ?? null;
}

function persist(): void {
  if (!memory) return;
  const { key, stories, username } = memory;
  const mapKey = normaliseUsername(username);
  const json = JSON.stringify(stories);
  writeChain = writeChain.then(async () => {
    const map = loadVaultMap();
    const entry = map.vaults[mapKey];
    if (!entry) return;
    const encrypted = await encryptStories(key, json);
    map.vaults[mapKey] = {
      ...entry,
      iv: encrypted.iv,
      data: encrypted.data,
      updatedAt: new Date().toISOString(),
    };
    saveVaultMap(map);
  });
}

export type CreateVaultResult =
  | { ok: true }
  | {
      ok: false;
      reason: "invalid_username" | "username_taken" | "short_password" | "failed";
      message: string;
    };

export type UnlockResult =
  | { ok: true }
  | {
      ok: false;
      reason: "unknown_username" | "wrong_password" | "rate_limited";
      message: string;
      retryAfterSeconds?: number;
    };

const UNKNOWN_USERNAME: UnlockResult = {
  ok: false,
  reason: "unknown_username",
  message:
    "No private vault on this device uses that username. Check the spelling, or create a new vault.",
};

const WRONG_VAULT_PASSWORD: UnlockResult = {
  ok: false,
  reason: "wrong_password",
  message:
    "That password does not open this vault. If you forgot it, we cannot recover the stories — there is no reset.",
};

function attemptKey(username: string): string {
  return normaliseUsername(username);
}

function blockedFor(username: string): number {
  const entry = unlockAttempts.get(attemptKey(username));
  if (!entry) return 0;
  const remaining = entry.blockedUntil - Date.now();
  return remaining > 0 ? remaining : 0;
}

function recordUnlockFailure(username: string): void {
  const key = attemptKey(username);
  const entry = unlockAttempts.get(key) ?? { failures: 0, blockedUntil: 0 };
  entry.failures += 1;
  const over = entry.failures - FREE_UNLOCK_ATTEMPTS;
  const delay =
    over <= 0
      ? 0
      : Math.min(UNLOCK_DELAY_MS * 2 ** (over - 1), MAX_UNLOCK_DELAY_MS);
  entry.blockedUntil = Date.now() + delay;
  unlockAttempts.set(key, entry);
}

function clearUnlockFailures(username: string): void {
  unlockAttempts.delete(attemptKey(username));
}

export async function createVault(
  username: string,
  password: string,
): Promise<CreateVaultResult> {
  if (!isValidUsername(username)) {
    return {
      ok: false,
      reason: "invalid_username",
      message: `Choose a username of 1 to ${MAX_USERNAME_LENGTH} characters.`,
    };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      reason: "short_password",
      message: `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
    };
  }

  const mapKey = normaliseUsername(username);
  const map = loadVaultMap();
  if (map.vaults[mapKey]) {
    return {
      ok: false,
      reason: "username_taken",
      message:
        "That username already has a vault on this device. Enter its password to add this story, or choose a different username.",
    };
  }

  const salt = randomSalt();
  const key = await deriveKey(password, salt);
  const encrypted = await encryptStories(key, "[]");
  const now = new Date().toISOString();
  map.vaults[mapKey] = {
    username: username.normalize("NFKC").trim().replace(/\s+/g, " "),
    vaultId: newVaultId(),
    salt,
    iv: encrypted.iv,
    data: encrypted.data,
    createdAt: now,
    updatedAt: now,
  };
  try {
    saveVaultMap(map);
  } catch {
    return {
      ok: false,
      reason: "failed",
      message: "This device could not store the vault. Nothing was saved.",
    };
  }

  memory = { username: map.vaults[mapKey].username, key, stories: [] };
  emit({ unlocked: true, autoLocked: false });
  return { ok: true };
}

export async function unlockVault(
  username: string,
  password: string,
): Promise<UnlockResult> {
  const mapKey = normaliseUsername(username);
  if (!mapKey) return UNKNOWN_USERNAME;

  const waitMs = blockedFor(username);
  if (waitMs > 0) {
    return {
      ok: false,
      reason: "rate_limited",
      message: "Too many attempts. Please wait a moment and try again.",
      retryAfterSeconds: Math.max(1, Math.ceil(waitMs / 1000)),
    };
  }

  const entry = loadVaultMap().vaults[mapKey];
  if (!entry) return UNKNOWN_USERNAME;

  const key = await deriveKey(password, entry.salt);
  let stories: PrivateStory[];
  try {
    stories = await decryptStories(key, entry.iv, entry.data);
  } catch {
    recordUnlockFailure(username);
    return WRONG_VAULT_PASSWORD;
  }

  clearUnlockFailures(username);
  memory = { username: entry.username, key, stories };
  emit({ unlocked: true, autoLocked: false });
  return { ok: true };
}

/**
 * Copies the pre-username vault into the map under `username`. The legacy key
 * is only ever read, so a failed or abandoned migration leaves it untouched.
 */
export async function attachLegacyVault(
  username: string,
  password: string,
): Promise<UnlockResult> {
  if (!isValidUsername(username)) {
    return {
      ok: false,
      reason: "unknown_username",
      message: `Choose a username of 1 to ${MAX_USERNAME_LENGTH} characters.`,
    };
  }
  const legacy = loadLegacyVault();
  if (!legacy) return UNKNOWN_USERNAME;

  const candidate = await sha256Hex(`${legacy.salt}:${password}`);
  if (candidate !== legacy.passwordHash) {
    recordUnlockFailure(username);
    return WRONG_VAULT_PASSWORD;
  }

  const key = await deriveKey(password, legacy.salt);
  let stories: PrivateStory[];
  try {
    stories =
      legacy.iv && legacy.data
        ? await decryptStories(key, legacy.iv, legacy.data)
        : legacy.stories ?? [];
  } catch {
    return WRONG_VAULT_PASSWORD;
  }

  const mapKey = normaliseUsername(username);
  const map = loadVaultMap();
  if (map.vaults[mapKey]) {
    return {
      ok: false,
      reason: "unknown_username",
      message:
        "That username already has a vault on this device. Choose a different username for this one.",
    };
  }

  const encrypted = await encryptStories(key, JSON.stringify(stories));
  const now = new Date().toISOString();
  map.vaults[mapKey] = {
    username: username.normalize("NFKC").trim().replace(/\s+/g, " "),
    vaultId: legacy.vaultId ?? newVaultId(),
    salt: legacy.salt,
    iv: encrypted.iv,
    data: encrypted.data,
    createdAt: now,
    updatedAt: now,
  };
  try {
    saveVaultMap(map);
  } catch {
    return {
      ok: false,
      reason: "unknown_username",
      message: "This device could not store the copy. Your existing vault is unchanged.",
    };
  }

  // Verify the copy before trusting it: same count, same ids.
  const written = loadVaultMap().vaults[mapKey];
  let verified: PrivateStory[] | null = null;
  try {
    verified = written ? await decryptStories(key, written.iv, written.data) : null;
  } catch {
    verified = null;
  }
  const sameStories =
    verified !== null &&
    verified.length === stories.length &&
    verified.every((story, index) => story.id === stories[index].id);
  if (!sameStories) {
    const rollback = loadVaultMap();
    delete rollback.vaults[mapKey];
    try {
      saveVaultMap(rollback);
    } catch {
      // The legacy vault is still the only copy; nothing else can be done.
    }
    return {
      ok: false,
      reason: "unknown_username",
      message:
        "The copy could not be verified, so it was discarded. Your existing vault is unchanged.",
    };
  }

  clearUnlockFailures(username);
  memory = { username: map.vaults[mapKey].username, key, stories };
  emit({ unlocked: true, autoLocked: false });
  return { ok: true };
}

export function lockVault(options?: { auto?: boolean }): void {
  const wasUnlocked = memory !== null;
  memory = null;
  if (changeDraft) changeDraftInterrupted = true;
  emit({
    unlocked: false,
    autoLocked: options?.auto && wasUnlocked ? true : false,
  });
}

export function setPendingEdit(id: string, text: string): void {
  pendingEdits.set(id, text);
}

export function getPendingEdit(id: string): string | undefined {
  return pendingEdits.get(id);
}

export function clearPendingEdit(id: string): void {
  pendingEdits.delete(id);
}

export function listStories(): PrivateStory[] {
  if (!memory) return [];
  return [...memory.stories].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
}

export function addStory(input: {
  title: string;
  fullStory: string;
}): PrivateStory | null {
  if (!memory) return null;
  const now = new Date().toISOString();
  const story: PrivateStory = {
    id: crypto.randomUUID(),
    title: input.title.trim() || "Untitled story",
    fullStory: input.fullStory,
    createdAt: now,
    updatedAt: now,
    sharedAt: null,
  };
  memory.stories.push(story);
  persist();
  return story;
}

export function updateStory(
  id: string,
  patch: Partial<Pick<PrivateStory, "title" | "fullStory" | "sharedAt">>,
): void {
  if (!memory) return;
  const story = memory.stories.find((s) => s.id === id);
  if (!story) return;
  Object.assign(story, patch, { updatedAt: new Date().toISOString() });
  persist();
}

export function deleteStory(id: string): void {
  if (!memory) return;
  memory.stories = memory.stories.filter((s) => s.id !== id);
  pendingEdits.delete(id);
  persist();
}

// --- changing the vault password -----------------------------------------

export type ChangePasswordResult =
  | { ok: true }
  | {
      ok: false;
      reason: "locked" | "wrong_password" | "rate_limited" | "server" | "failed";
      message: string;
      retryAfterSeconds?: number;
    };

const WRONG_PASSWORD: ChangePasswordResult = {
  ok: false,
  reason: "wrong_password",
  message: "That password is not correct.",
};

const NOT_CHANGED: ChangePasswordResult = {
  ok: false,
  reason: "failed",
  message: "Your password was not changed. Your stories are unchanged.",
};

const UNREACHABLE: ChangePasswordResult = {
  ok: false,
  reason: "server",
  message:
    "We could not reach the server, so your password was not changed. Your stories are unchanged.",
};

function restoreVaultRaw(raw: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (raw === null) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Nothing further can be done here; the caller reports the failure.
  }
}

function announcePasswordChanged(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(EPOCH_KEY, String(Date.now()));
  } catch {
    // Storage may be full; the broadcast below still reaches other tabs.
  }
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      channel.postMessage({ type: "password_changed" });
      channel.close();
    }
  } catch {
    // BroadcastChannel is optional; other tabs still lock on their next check.
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === EPOCH_KEY) lockVault();
  });
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent) => {
      if ((event.data as { type?: string } | null)?.type === "password_changed") {
        lockVault();
      }
    };
  }
}

/**
 * Re-encrypts the vault under a new password.
 *
 * The current password is checked twice: once here, by re-deriving the key
 * and decrypting the existing ciphertext (an authenticated check — a wrong
 * password cannot produce plaintext), and once by the server against its
 * stored hash, which issues a single-use ticket. The new vault object is
 * built entirely in memory and written with one localStorage call, so a
 * failure at any point leaves the previous vault exactly as it was.
 */
export async function changeVaultPassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<ChangePasswordResult> {
  if (!memory) {
    return {
      ok: false,
      reason: "locked",
      message:
        "Your stories are locked. Enter your password to open them again.",
    };
  }

  // Let any queued save finish first, so the vault read below is current and
  // a late write cannot overwrite the new vault afterwards.
  await writeChain.catch(() => undefined);

  const mapKey = normaliseUsername(memory.username);
  const map = loadVaultMap();
  const entry = map.vaults[mapKey];
  if (!entry) {
    return {
      ok: false,
      reason: "locked",
      message:
        "Your stories are locked. Enter your password to open them again.",
    };
  }

  if (input.newPassword.length < MIN_CHANGE_PASSWORD_LENGTH) {
    return {
      ok: false,
      reason: "failed",
      message: `Use at least ${MIN_CHANGE_PASSWORD_LENGTH} characters.`,
    };
  }

  let stories: PrivateStory[];
  try {
    const currentKey = await deriveKey(input.currentPassword, entry.salt);
    stories = await decryptStories(currentKey, entry.iv, entry.data);
  } catch {
    return WRONG_PASSWORD;
  }

  const vaultId = entry.vaultId;

  let ticket: string;
  try {
    const response = await fetch("/api/private-vault/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vaultId, currentPassword: input.currentPassword }),
    });
    const data = (await response.json().catch(() => null)) as
      | { ticket?: string; error?: string; retryAfterSeconds?: number }
      | null;
    if (response.status === 429) {
      return {
        ok: false,
        reason: "rate_limited",
        message:
          data?.error ?? "Too many attempts. Please wait a moment and try again.",
        retryAfterSeconds: data?.retryAfterSeconds,
      };
    }
    if (response.status === 401) return WRONG_PASSWORD;
    if (!response.ok || typeof data?.ticket !== "string") return UNREACHABLE;
    ticket = data.ticket;
  } catch {
    return UNREACHABLE;
  }

  const salt = randomSalt();
  const key = await deriveKey(input.newPassword, salt);
  const encrypted = await encryptStories(key, JSON.stringify(stories));

  if (failNextWrite) {
    failNextWrite = false;
    return NOT_CHANGED;
  }

  const previousRaw =
    typeof window === "undefined"
      ? null
      : window.localStorage.getItem(STORAGE_KEY);

  const nextMap: VaultMap = {
    version: 2,
    vaults: {
      ...map.vaults,
      [mapKey]: {
        ...entry,
        salt,
        iv: encrypted.iv,
        data: encrypted.data,
        updatedAt: new Date().toISOString(),
      },
    },
  };

  try {
    saveVaultMap(nextMap);
  } catch {
    restoreVaultRaw(previousRaw);
    return NOT_CHANGED;
  }

  const written = loadVaultMap().vaults[mapKey];
  if (!written || written.salt !== salt) {
    restoreVaultRaw(previousRaw);
    return NOT_CHANGED;
  }

  try {
    const response = await fetch("/api/private-vault/commit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vaultId, ticket, newPassword: input.newPassword }),
    });
    if (!response.ok) {
      restoreVaultRaw(previousRaw);
      const data = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      return {
        ok: false,
        reason: "failed",
        message:
          data?.error ??
          "Your password was not changed. Your stories are unchanged.",
      };
    }
  } catch {
    restoreVaultRaw(previousRaw);
    return UNREACHABLE;
  }

  memory = { username: memory.username, key, stories };
  clearChangePasswordDraft();
  announcePasswordChanged();
  return { ok: true };
}

export function setChangePasswordDraft(draft: ChangePasswordDraft): void {
  changeDraft = draft;
}

export function getChangePasswordDraft(): ChangePasswordDraft | null {
  return changeDraft;
}

export function isChangePasswordDraftInterrupted(): boolean {
  return changeDraftInterrupted;
}

export function clearChangePasswordDraft(): void {
  changeDraft = null;
  changeDraftInterrupted = false;
}

/** Test-only: makes the next password change fail just before it writes. */
export function __failNextVaultWriteForTest(): void {
  if (process.env.NODE_ENV === "production") return;
  failNextWrite = true;
}
