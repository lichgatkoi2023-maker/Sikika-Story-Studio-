/**
 * Client-only, per-device store for stories a user chose to "Keep Private".
 *
 * The vault is gated by a password the storyteller creates themselves. The
 * password is never stored in plain text — only a salted SHA-256 hash is
 * kept, so it cannot be recovered if forgotten. There is deliberately no
 * password-reset flow: recovering it would mean the app (or anyone with
 * access to the storage) could read private stories without the password.
 */

export type PrivateStory = {
  id: string;
  title: string;
  fullStory: string;
  createdAt: string;
  updatedAt: string;
  sharedAt: string | null;
};

type PrivateVault = {
  salt: string;
  passwordHash: string;
  stories: PrivateStory[];
};

const STORAGE_KEY = "sikika_private_stories_v1";
export const PRIVATE_UNLOCK_SESSION_KEY = "sikika_private_vault_unlocked";
export const MIN_PASSWORD_LENGTH = 4;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return bytesToHex(new Uint8Array(digest));
}

function randomSalt(): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
}

function loadVault(): PrivateVault | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PrivateVault;
  } catch {
    return null;
  }
}

function saveVault(vault: PrivateVault): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(vault));
}

export function hasVault(): boolean {
  return loadVault() !== null;
}

export function isVaultUnlockedThisSession(): boolean {
  if (typeof window === "undefined") return false;
  return window.sessionStorage.getItem(PRIVATE_UNLOCK_SESSION_KEY) === "true";
}

export function markVaultUnlocked(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(PRIVATE_UNLOCK_SESSION_KEY, "true");
}

export async function createVault(password: string): Promise<void> {
  const salt = randomSalt();
  const passwordHash = await sha256Hex(`${salt}:${password}`);
  saveVault({ salt, passwordHash, stories: [] });
}

export async function verifyPassword(password: string): Promise<boolean> {
  const vault = loadVault();
  if (!vault) return false;
  const candidate = await sha256Hex(`${vault.salt}:${password}`);
  return candidate === vault.passwordHash;
}

export function listStories(): PrivateStory[] {
  const vault = loadVault();
  if (!vault) return [];
  return [...vault.stories].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
}

export function addStory(input: {
  title: string;
  fullStory: string;
}): PrivateStory | null {
  const vault = loadVault();
  if (!vault) return null;
  const now = new Date().toISOString();
  const story: PrivateStory = {
    id: crypto.randomUUID(),
    title: input.title.trim() || "Untitled story",
    fullStory: input.fullStory,
    createdAt: now,
    updatedAt: now,
    sharedAt: null,
  };
  vault.stories.push(story);
  saveVault(vault);
  return story;
}

export function updateStory(
  id: string,
  patch: Partial<Pick<PrivateStory, "title" | "fullStory" | "sharedAt">>,
): void {
  const vault = loadVault();
  if (!vault) return;
  const story = vault.stories.find((s) => s.id === id);
  if (!story) return;
  Object.assign(story, patch, { updatedAt: new Date().toISOString() });
  saveVault(vault);
}

export function deleteStory(id: string): void {
  const vault = loadVault();
  if (!vault) return;
  vault.stories = vault.stories.filter((s) => s.id !== id);
  saveVault(vault);
}
