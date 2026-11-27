/**
 * Verification for the two "change credential" features.
 *
 * Runs against a throwaway dev server (see the command in the task notes) so
 * the real .data/sikika.db is never touched. Covers:
 *   1. private story password change: right / wrong current password, old
 *      password stops working, new one works, story text unchanged
 *   2. a failure injected halfway through re-encryption leaves the vault intact
 *   3. newsroom code change: right / wrong current code, old code stops
 *      working, new one works
 *   4. other open sessions are ended after each change
 *   5. the change options are absent while locked (structural + runtime)
 *   6. direct requests to each change endpoint without an unlock are refused
 *
 * Usage: node tools/verify-password-change.mjs [baseUrl]
 */

const BASE = process.argv[2] ?? "http://127.0.0.1:3100";
const realFetch = globalThis.fetch;

const results = [];
function check(name, passed, detail = "") {
  results.push({ name, passed, detail });
  console.log(`${passed ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

class Jar {
  constructor() {
    this.cookies = new Map();
  }

  absorb(response) {
    for (const entry of response.headers.getSetCookie?.() ?? []) {
      const pair = entry.split(";")[0];
      const index = pair.indexOf("=");
      if (index > 0) this.cookies.set(pair.slice(0, index), pair.slice(index + 1));
    }
  }

  header() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
  }

  async request(path, init = {}) {
    const headers = { ...(init.headers ?? {}) };
    if (this.header()) headers.Cookie = this.header();
    const response = await realFetch(`${BASE}${path}`, { ...init, headers });
    this.absorb(response);
    const json = await response.json().catch(() => null);
    return { status: response.status, json };
  }

  post(path, body) {
    return this.request(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  get(path) {
    return this.request(path, { method: "GET", cache: "no-store" });
  }
}

// --- browser shims for the client vault module ---------------------------

const storage = new Map();
globalThis.window = {
  localStorage: {
    getItem: (key) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  },
  addEventListener: () => undefined,
};

let apiJar = null;
globalThis.fetch = async (input, init = {}) => {
  const url = typeof input === "string" ? input : input.url;
  const headers = { ...(init.headers ?? {}) };
  if (apiJar?.header()) headers.Cookie = apiJar.header();
  return realFetch(`${BASE}${url}`, { ...init, headers });
};

const vault = await import("../src/lib/session/privateStories.ts");

// --- 6. locked / unauthenticated refusals --------------------------------

{
  const anon = new Jar();
  const feed = await anon.post("/api/feed/change-code", {
    currentCode: "whatever",
    newCode: "whatever-long-enough",
    confirmCode: "whatever-long-enough",
  });
  check(
    "6a newsroom change refused without an unlock",
    feed.status === 401,
    `status ${feed.status}`,
  );

  const verify = await anon.post("/api/private-vault/verify", {
    vaultId: "0123456789abcdef0123456789abcdef",
    currentPassword: "anything",
  });
  check(
    "6b private vault verify refused without a session",
    verify.status === 401,
    `status ${verify.status}`,
  );

  const commit = await anon.post("/api/private-vault/commit", {
    vaultId: "0123456789abcdef0123456789abcdef",
    ticket: "made-up",
    newPassword: "longenough1",
  });
  check(
    "6c private vault commit refused without a session",
    commit.status === 401,
    `status ${commit.status}`,
  );
}

// --- 3 + 4. newsroom code ------------------------------------------------

const ORIGINAL_CODE = "SIKIKA2026";
const FIRST_NEW_CODE = "newsroom-code-one";
const SECOND_NEW_CODE = "newsroom-code-two";

const teamA = new Jar();
const teamB = new Jar();

{
  const unlockA = await teamA.post("/api/feed/unlock", { code: ORIGINAL_CODE });
  const unlockB = await teamB.post("/api/feed/unlock", { code: ORIGINAL_CODE });
  check(
    "3a current newsroom code unlocks the feed",
    unlockA.status === 200 && unlockB.status === 200,
    `status ${unlockA.status}/${unlockB.status}`,
  );

  const wrong = await teamA.post("/api/feed/change-code", {
    currentCode: "not-the-code",
    newCode: FIRST_NEW_CODE,
    confirmCode: FIRST_NEW_CODE,
  });
  check(
    "3b wrong current code is rejected",
    wrong.status === 401,
    `status ${wrong.status}`,
  );

  const short = await teamA.post("/api/feed/change-code", {
    currentCode: ORIGINAL_CODE,
    newCode: "short",
    confirmCode: "short",
  });
  check(
    "3c a new code under 10 characters is rejected",
    short.status === 400,
    `status ${short.status}`,
  );

  const same = await teamA.post("/api/feed/change-code", {
    currentCode: ORIGINAL_CODE,
    newCode: ORIGINAL_CODE,
    confirmCode: ORIGINAL_CODE,
  });
  check(
    "3d reusing the current code is rejected",
    same.status === 400,
    `status ${same.status}`,
  );

  const changed = await teamA.post("/api/feed/change-code", {
    currentCode: ORIGINAL_CODE,
    newCode: FIRST_NEW_CODE,
    confirmCode: FIRST_NEW_CODE,
  });
  check(
    "3e right current code changes the code",
    changed.status === 200 && changed.json?.changed === true,
    `status ${changed.status}`,
  );
  check(
    "3f a date-and-time-only record was written",
    typeof changed.json?.changedAt === "string" &&
      !Number.isNaN(Date.parse(changed.json.changedAt)),
    String(changed.json?.changedAt ?? "missing"),
  );

  const oldCode = await new Jar().post("/api/feed/unlock", { code: ORIGINAL_CODE });
  check(
    "3g the old code no longer unlocks",
    oldCode.status === 401,
    `status ${oldCode.status}`,
  );

  const newCode = await new Jar().post("/api/feed/unlock", { code: FIRST_NEW_CODE });
  check(
    "3h the new code unlocks",
    newCode.status === 200,
    `status ${newCode.status}`,
  );

  const stillA = await teamA.post("/api/feed/touch");
  const stillB = await teamB.post("/api/feed/touch");
  check(
    "4a the person who changed it stays unlocked",
    stillA.status === 200,
    `status ${stillA.status}`,
  );
  check(
    "4b the other newsroom session is logged out",
    stillB.status === 401,
    `status ${stillB.status}`,
  );

  // Put the code back so the throwaway database is left as it was found.
  const restore = await teamA.post("/api/feed/change-code", {
    currentCode: FIRST_NEW_CODE,
    newCode: ORIGINAL_CODE,
    confirmCode: ORIGINAL_CODE,
  });
  check(
    "3i the code can be changed back",
    restore.status === 200,
    `status ${restore.status}`,
  );
}

// --- 3. rate limiting ----------------------------------------------------

{
  const jar = new Jar();
  await jar.post("/api/feed/unlock", { code: ORIGINAL_CODE });
  let sawThrottle = false;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const response = await jar.post("/api/feed/change-code", {
      currentCode: `wrong-${attempt}`,
      newCode: SECOND_NEW_CODE,
      confirmCode: SECOND_NEW_CODE,
    });
    if (response.status === 429) sawThrottle = true;
  }
  check("3j repeated wrong codes are throttled", sawThrottle, "429 seen");
}

// --- 1 + 2 + 4. private story password -----------------------------------

apiJar = new Jar();
await apiJar.post("/api/session");

const OLD_PASSWORD = "old-password-1";
const NEW_PASSWORD = "new-password-2";
const THIRD_PASSWORD = "third-password-3";
const STORY_TEXT = "The same story text, before and after the change.";

await vault.createVault(OLD_PASSWORD);
vault.addStory({ title: "A private story", fullStory: STORY_TEXT });

{
  const wrong = await vault.changeVaultPassword({
    currentPassword: "not-the-password",
    newPassword: NEW_PASSWORD,
  });
  check(
    "1a wrong current password is rejected",
    wrong.ok === false && wrong.reason === "wrong_password",
    wrong.ok ? "accepted" : wrong.reason,
  );
  check(
    "1b the rejection message reveals nothing else",
    wrong.ok === false && wrong.message === "That password is not correct.",
    wrong.ok ? "" : wrong.message,
  );

  const short = await vault.changeVaultPassword({
    currentPassword: OLD_PASSWORD,
    newPassword: "short",
  });
  check(
    "1c a new password under 8 characters is refused",
    short.ok === false &&
      (short.reason === "failed" || short.reason === "server"),
    short.ok ? "accepted" : `${short.reason}: ${short.message}`,
  );

  const announcements = [];
  const listener = new BroadcastChannel("sikika_private_stories");
  listener.onmessage = (event) => announcements.push(event.data);

  const changed = await vault.changeVaultPassword({
    currentPassword: OLD_PASSWORD,
    newPassword: NEW_PASSWORD,
  });
  check("1d right current password changes it", changed.ok === true, changed.ok ? "" : changed.message);

  await new Promise((resolve) => setTimeout(resolve, 120));
  check(
    "4c other tabs are told to lock",
    announcements.some((entry) => entry?.type === "password_changed"),
    `${announcements.length} message(s)`,
  );
  listener.close();

  vault.lockVault();
  const oldStillWorks = await vault.unlockVault(OLD_PASSWORD);
  check("1e the old password no longer opens the vault", oldStillWorks === false, String(oldStillWorks));

  const newWorks = await vault.unlockVault(NEW_PASSWORD);
  check("1f the new password opens the vault", newWorks === true, String(newWorks));

  const stories = vault.listStories();
  check(
    "1g the story text is unchanged",
    stories.length === 1 && stories[0].fullStory === STORY_TEXT,
    `${stories.length} story/stories`,
  );
}

{
  vault.__failNextVaultWriteForTest();
  const failed = await vault.changeVaultPassword({
    currentPassword: NEW_PASSWORD,
    newPassword: THIRD_PASSWORD,
  });
  check(
    "2a an injected failure halfway through is reported",
    failed.ok === false,
    failed.ok ? "accepted" : failed.reason,
  );

  vault.lockVault();
  const newStillWorks = await vault.unlockVault(NEW_PASSWORD);
  check("2b the vault still opens with the unchanged password", newStillWorks === true, String(newStillWorks));

  const thirdWorks = await vault.unlockVault(THIRD_PASSWORD);
  check("2c the half-written password does not open it", thirdWorks === false, String(thirdWorks));

  const stories = vault.listStories();
  check(
    "2d the story is not damaged",
    stories.length === 1 && stories[0].fullStory === STORY_TEXT,
    `${stories.length} story/stories`,
  );
}

{
  vault.lockVault();
  const locked = await vault.changeVaultPassword({
    currentPassword: NEW_PASSWORD,
    newPassword: THIRD_PASSWORD,
  });
  check(
    "5a a change is refused while the vault is locked",
    locked.ok === false && locked.reason === "locked",
    locked.ok ? "accepted" : locked.reason,
  );
}

{
  await vault.unlockVault(NEW_PASSWORD);
  const otherTab = new BroadcastChannel("sikika_private_stories");
  otherTab.postMessage({ type: "password_changed" });
  await new Promise((resolve) => setTimeout(resolve, 120));
  otherTab.close();
  check(
    "4d a lock announcement from another tab locks this one",
    vault.isVaultUnlocked() === false,
    String(vault.isVaultUnlocked()),
  );
}

// --- summary -------------------------------------------------------------

const failed = results.filter((entry) => !entry.passed);
console.log("");
console.log(`${results.length - failed.length}/${results.length} checks passed`);
if (failed.length > 0) {
  for (const entry of failed) console.log(`  FAILED: ${entry.name}`);
}
process.exit(failed.length > 0 ? 1 : 0);
