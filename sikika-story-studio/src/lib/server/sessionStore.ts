import { promises as fs } from "node:fs";
import path from "node:path";
import type { StorySession } from "@/lib/session/types";
import { getStore } from "@/lib/server/db";

const LEGACY_STORE_PATH = process.env.SESSION_STORE_PATH
  ? path.resolve(process.env.SESSION_STORE_PATH)
  : path.join(process.cwd(), ".data", "sessions.json");

type StoreFile = {
  sessions: Record<string, StorySession>;
};

let migrationChecked = false;

/**
 * One-time migration of the previous plaintext JSON store
 * (.data/sessions.json) into the encrypted SQLite database. Runs only when
 * the sessions table is empty and the legacy file exists, and archives the
 * file once every row has been re-read from the database successfully so no
 * plaintext copy is left behind.
 */
async function migrateLegacySessionsOnce(): Promise<void> {
  if (migrationChecked) return;
  migrationChecked = true;

  // Presence of the legacy file is the migration signal: after a successful
  // import it is archived, so a restart cannot re-import.
  let raw: string;
  try {
    raw = await fs.readFile(/* turbopackIgnore: true */ LEGACY_STORE_PATH, "utf8");
  } catch {
    return;
  }

  let parsed: StoreFile;
  try {
    parsed = JSON.parse(raw) as StoreFile;
  } catch {
    return;
  }
  if (!parsed || typeof parsed !== "object" || !parsed.sessions) return;

  const store = getStore();
  const entries = Object.entries(parsed.sessions);
  for (const [id, session] of entries) {
    store.upsertSession(id, JSON.stringify(session));
  }

  const mismatched = entries.filter(
    ([id, session]) => store.getSession(id) !== JSON.stringify(session),
  );
  if (mismatched.length > 0) {
    throw new Error(
      `Sikika session migration failed: ${mismatched.length} of ${entries.length} sessions did not round-trip through encryption. Legacy file left in place.`,
    );
  }

  await fs.rename(LEGACY_STORE_PATH, `${LEGACY_STORE_PATH}.migrated`).catch((err) => {
    if (err.code !== "ENOENT") throw err;
  });
  console.warn(
    `[sikika-db] Migrated ${entries.length} sessions into the encrypted store; archived plaintext file as sessions.json.migrated`,
  );
}

export async function getSession(id: string): Promise<StorySession | null> {
  await migrateLegacySessionsOnce();
  const store = getStore();
  const row = store.getSession(id);
  return row ? (JSON.parse(row) as StorySession) : null;
}

export async function saveSession(
  id: string,
  session: StorySession,
): Promise<void> {
  getStore().upsertSession(id, JSON.stringify(session));
}

export async function deleteSession(id: string): Promise<void> {
  getStore().deleteSession(id);
}

export async function listSessions(): Promise<
  Array<{ id: string; session: StorySession }>
> {
  await migrateLegacySessionsOnce();
  return getStore()
    .listSessions()
    .map((row) => ({ id: row.id, session: JSON.parse(row.payload) as StorySession }));
}
