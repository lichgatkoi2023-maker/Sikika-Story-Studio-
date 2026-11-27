/**
 * Encrypted SQLite persistence for the Sikika Story Studio backend.
 *
 * Uses Node's built-in `node:sqlite` (no native install step needed) and
 * encrypts every user-originated value with AES-256-GCM before it touches
 * disk. Row ids and timestamps are kept plaintext solely so the store can
 * look rows up and order them; all user content (story text, titles, draft
 * sections, answers, contact info, full session JSON) is stored as
 * `iv:tag:ciphertext` and is unreadable without the key.
 *
 * Key resolution (in order of precedence):
 *   1. SIKIKA_DB_KEY — passphrase from env, hardened with scrypt using a
 *      random salt persisted in the database's `meta` table.
 *   2. .data/sikika-db.key — a 32-byte random key written on first run.
 *      In development this is created automatically; in production startup
 *      fails instead, so a deployed DB is never silently unlocked by a
 *      generated keyfile.
 */

import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const DEFAULT_DB_PATH = path.join(process.cwd(), ".data", "sikika.db");
const KEY_FILE_NAME = "sikika-db.key";

const globalRef = globalThis as unknown as {
  __sikikaDb: SikikaDb | undefined;
};

export type SessionRow = { id: string; payload: string };
export type FeedRow = { id: string; payload: string };

type MetaStore = {
  get(key: string): string | null;
  set(key: string, value: string): void;
};

class SikikaDb {
  private db: DatabaseSync;
  private key: Buffer;
  private meta: MetaStore;

  constructor(db: DatabaseSync, key: Buffer, meta: MetaStore) {
    this.db = db;
    this.key = key;
    this.meta = meta;
  }

  /** Encrypts a payload, binding it to `aad` (e.g. the row id) so a
   *  ciphertext cannot be swapped to a different row. */
  encrypt(payload: string, aad: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.key, iv);
    cipher.setAAD(Buffer.from(aad, "utf8"));
    const ct = Buffer.concat([cipher.update(payload, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return [iv.toString("base64"), tag.toString("base64"), ct.toString("base64")].join(":");
  }

  decrypt(payload: string, aad: string): string {
    const parts = payload.split(":");
    if (parts.length !== 3) throw new Error("Malformed encrypted payload");
    const [ivB64, tagB64, ctB64] = parts;
    const decipher = createDecipheriv(
      "aes-256-gcm",
      this.key,
      Buffer.from(ivB64, "base64"),
    );
    decipher.setAAD(Buffer.from(aad, "utf8"));
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));
    return Buffer.concat([
      decipher.update(Buffer.from(ctB64, "base64")),
      decipher.final(),
    ]).toString("utf8");
  }

  // --- meta ---------------------------------------------------------------

  /** Plaintext key/value metadata (salts, hashes, timestamps). Never user
   *  story content — that always goes through encrypt(). */
  getMeta(key: string): string | null {
    return this.meta.get(key);
  }

  setMeta(key: string, value: string): void {
    this.meta.set(key, value);
  }

  // --- sessions -----------------------------------------------------------

  upsertSession(id: string, payload: string): void {
    const now = Date.now();
    this.db
      .prepare(
        `INSERT INTO sessions (id, payload, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
      )
      .run(id, this.encrypt(payload, id), now);
  }

  getSession(id: string): string | null {
    const row = this.db
      .prepare("SELECT payload FROM sessions WHERE id = ?")
      .get(id) as { payload: string } | undefined;
    if (!row) return null;
    return this.decrypt(row.payload, id);
  }

  deleteSession(id: string): void {
    this.db.prepare("DELETE FROM sessions WHERE id = ?").run(id);
  }

  listSessions(): SessionRow[] {
    const rows = this.db
      .prepare("SELECT id, payload FROM sessions ORDER BY updated_at DESC")
      .all() as Array<{ id: string; payload: string }>;
    return rows.map((r) => ({ id: r.id, payload: this.decrypt(r.payload, r.id) }));
  }

  // --- feed ---------------------------------------------------------------

  insertFeedStory(id: string, payload: string, createdAtMs: number): void {
    this.db
      .prepare("INSERT INTO feed_stories (id, payload, created_at) VALUES (?, ?, ?)")
      .run(id, this.encrypt(payload, id), createdAtMs);
  }

  listFeedStories(): FeedRow[] {
    const rows = this.db
      .prepare("SELECT id, payload FROM feed_stories ORDER BY created_at DESC")
      .all() as Array<{ id: string; payload: string }>;
    return rows.map((r) => ({ id: r.id, payload: this.decrypt(r.payload, r.id) }));
  }
}

export function storePath(): string {
  return process.env.SIKIKA_DB_PATH
    ? path.resolve(process.env.SIKIKA_DB_PATH)
    : DEFAULT_DB_PATH;
}

function resolveKey(db: DatabaseSync, meta: MetaStore): Buffer {
  const envPassphrase = process.env.SIKIKA_DB_KEY;

  if (envPassphrase) {
    let salt = meta.get("key_salt");
    if (!salt) {
      salt = randomBytes(16).toString("hex");
      meta.set("key_salt", salt);
    }
    return scryptSync(envPassphrase, salt, 32, {
      N: 1 << 15,
      maxmem: 64 * 1024 * 1024,
    });
  }

  const keyFile = path.join(path.dirname(storePath()), KEY_FILE_NAME);
  if (existsSync(keyFile)) {
    const hex = readFileSync(keyFile, "utf8").trim();
    return Buffer.from(hex, "hex");
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SIKIKA_DB_KEY is required in production: the encrypted DB would otherwise be unrecoverable once deployed.",
    );
  }

  const key = randomBytes(32);
  mkdirSync(path.dirname(keyFile), { recursive: true });
  writeFileSync(keyFile, key.toString("hex"), { mode: 0o600 });
  console.warn(
    "[sikika-db] No SIKIKA_DB_KEY set; generated dev keyfile at " +
      path.join(".data", KEY_FILE_NAME) +
      ". Set SIKIKA_DB_KEY in production.",
  );
  return key;
}

function open(): SikikaDb {
  if (globalRef.__sikikaDb) return globalRef.__sikikaDb;

  const resolved = storePath();
  mkdirSync(path.dirname(resolved), { recursive: true });

  const db = new DatabaseSync(resolved);
  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS feed_stories (
      id TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);

  const meta: MetaStore = {
    get(key) {
      const row = db.prepare("SELECT value FROM meta WHERE key = ?").get(key) as
        | { value: string }
        | undefined;
      return row?.value ?? null;
    },
    set(key, value) {
      db.prepare(
        `INSERT INTO meta (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      ).run(key, value);
    },
  };

  const sikikaDb = new SikikaDb(db, resolveKey(db, meta), meta);
  globalRef.__sikikaDb = sikikaDb;
  return sikikaDb;
}

export function getStore(): SikikaDb {
  return open();
}
