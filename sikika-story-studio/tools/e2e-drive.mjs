/**
 * End-to-end driver for the Sikika storyteller flow.
 *
 * Talks to the running Next.js app over HTTP exactly as the browser does:
 * creates a session, then posts each action in order, carrying the signed
 * session cookie. Prints the AI-derived questions and draft at each step so
 * two different stories can be compared.
 *
 * Usage: node tools/e2e-drive.mjs <baseUrl> <storyFile>
 */

import { readFileSync } from "node:fs";

const BASE = process.argv[2] ?? "http://127.0.0.1:3111";
const STORY_FILE = process.argv[3];

let cookie = "";

async function call(path, init = {}) {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { Cookie: cookie } : {}),
      ...(init.headers ?? {}),
    },
  });
  const setCookie = response.headers.getSetCookie?.() ?? [];
  for (const entry of setCookie) {
    const pair = entry.split(";")[0];
    if (pair.startsWith("sikika_session=")) cookie = pair;
  }
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text.slice(0, 300) };
  }
  return { status: response.status, json };
}

async function action(name, payload) {
  const { status, json } = await call("/api/session/action", {
    method: "POST",
    body: JSON.stringify({ action: name, payload }),
  });
  return { status, session: json.session, error: json.error };
}

function line(label, value) {
  console.log(`  ${label}: ${value}`);
}

const story = readFileSync(STORY_FILE, "utf8").trim();

console.log("=".repeat(72));
console.log(`STORY FILE: ${STORY_FILE}`);
console.log("=".repeat(72));
console.log(story);
console.log("-".repeat(72));

// 1. Create the session (sets the signed cookie).
const created = await call("/api/session", { method: "POST" });
console.log(`[1] create session -> HTTP ${created.status}, state=${created.json.session?.state}`);

// 2. Consent.
let r = await action("acknowledge_consent");
console.log(`[2] acknowledge_consent -> HTTP ${r.status}, state=${r.session?.state}`);

// 3. Enter the story.
r = await action("set_story_text", { text: story });
console.log(`[3] set_story_text -> HTTP ${r.status}`);

// 4. Continue from intake -> this is the first n8n call.
r = await action("continue_from_intake");
console.log(`[4] continue_from_intake -> HTTP ${r.status}, state=${r.session?.state}`);
if (r.error) line("ERROR", r.error);
line("aiStage", r.session?.aiStage);
line("aiCallCount", r.session?.aiCallCount);
line("identifierMatches", r.session?.identifierMatches?.length ?? 0);
line("aiIdentifiableInfoDetected", r.session?.aiIdentifiableInfoDetected);

if (r.session?.state === "IDENTIFIER_WARNING_REVIEW") {
  console.log("  -> identifier warning shown; continuing without changing anything");
  r = await action("continue_past_warnings");
  console.log(`[4b] continue_past_warnings -> HTTP ${r.status}, state=${r.session?.state}`);
  if (r.error) line("ERROR", r.error);
  line("aiStage", r.session?.aiStage);
  line("aiCallCount", r.session?.aiCallCount);
}

// 5. Walk the question rounds.
let guard = 0;
while (
  (r.session?.state === "FOLLOW_UP_ROUND_1" ||
    r.session?.state === "FOLLOW_UP_ROUND_2") &&
  guard < 12
) {
  guard += 1;
  const s = r.session;
  const q = s.questions[s.currentQuestionIndex];
  const round = s.state === "FOLLOW_UP_ROUND_2" ? 2 : 1;
  console.log(
    `[5] round ${round} | question ${s.answers.length + 1} of max 5 | total questions in session: ${s.questions.length}`,
  );
  line("question", q?.text ?? "(none)");
  if (!q) break;

  // Answer the first question of each round, skip the rest, so both the
  // answer and skip paths are exercised.
  const answeredInRound = s.answers.filter((a) => a.round === round).length;
  if (answeredInRound === 0) {
    r = await action("answer_question", {
      answer: `Fictional test answer for round ${round}: the neighbours shared food and the market slowly reopened.`,
    });
    console.log(`    answered -> HTTP ${r.status}, state=${r.session?.state}`);
  } else {
    r = await action("skip_question");
    console.log(`    skipped  -> HTTP ${r.status}, state=${r.session?.state}`);
  }
  if (r.error) line("ERROR", r.error);
  line("aiStage", r.session?.aiStage);
  line("aiCallCount", r.session?.aiCallCount);
}

const final = r.session;
console.log("-".repeat(72));
console.log(`[6] final state: ${final?.state}`);
line("total questions asked", final?.questions?.length);
line("total answers recorded", final?.answers?.length);
line("rounds used", [...new Set((final?.questions ?? []).map((q) => q.round))].join(", "));
line("aiStage", final?.aiStage);
line("aiCallCount", final?.aiCallCount);
line("aiDraftTitle", final?.aiDraftTitle);
line("aiClosingMessage", final?.aiClosingMessage);
line("aiLastError", final?.aiLastError);

if (final?.state === "STRUCTURED_DRAFT_REVIEW") {
  console.log("  FULL STORY:");
  console.log(`    ${JSON.stringify(final.fullStory)}`);

  // 7. Edit the story, then go to the decision.
  r = await action("update_full_story", {
    text: "EDITED BY THE STORYTELLER: this is my own wording.",
  });
  console.log(`[7] update_full_story -> HTTP ${r.status}, draftEdited=${r.session?.draftEdited}`);
  line("fullStory now", JSON.stringify(r.session?.fullStory));

  r = await action("go_to_decision");
  console.log(`[8] go_to_decision -> HTTP ${r.status}, state=${r.session?.state}`);

  // 8. Private path.
  r = await action("keep_private");
  console.log(`[9] keep_private -> HTTP ${r.status}, state=${r.session?.state}`);
  line("decision", JSON.stringify(r.session?.decision));
  line("leadSheet", r.session?.leadSheet === null ? "null (nothing shared)" : "PRESENT");
}

console.log("=".repeat(72));
