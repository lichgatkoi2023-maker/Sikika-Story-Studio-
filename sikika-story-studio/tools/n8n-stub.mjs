/**
 * Local stand-in for the n8n story-intake webhook.
 *
 * This exists ONLY so the Next.js app can be exercised end to end on a machine
 * that cannot reach the real n8n host. It speaks the same request/response
 * contract as the workflow's "Prepare Incoming Data" and final response nodes:
 *
 *   request : { session_id, form_stage, age_confirmed, story_text | answers_text }
 *   response: { stage, round_number, followup_questions, personal_story_draft,
 *               closing_message, identifiable_info_detected,
 *               identifiable_info_notes, requires_human_review, review_reason }
 *
 * It is NOT the AI. It returns deterministic, story-specific text so that two
 * different stories produce visibly different questions and drafts.
 *
 * Run:  node tools/n8n-stub.mjs [port]
 */

import { createServer } from "node:http";

const PORT = Number(process.argv[2] ?? 8787);

/** Per-session memory, mirroring how the n8n workflow keeps conversation state. */
const sessions = new Map();

function session(id) {
  if (!sessions.has(id)) {
    sessions.set(id, { initialStory: "", round1: "", round2: "", calls: [] });
  }
  return sessions.get(id);
}

function sentences(text) {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function firstSentence(text) {
  return sentences(text)[0] ?? text.trim();
}

function keywords(text) {
  const stop = new Set([
    "the", "and", "that", "with", "from", "this", "they", "them", "their",
    "there", "then", "when", "what", "were", "was", "had", "have", "has",
    "into", "over", "after", "before", "because", "about", "would", "could",
    "our", "ours", "for", "not", "but", "all", "one", "two", "day", "days",
    "week", "weeks", "month", "months", "year", "years", "very", "just",
    "still", "also", "some", "any", "each", "every", "which", "while",
  ]);
  const counts = new Map();
  for (const word of text.toLowerCase().match(/[a-z']{4,}/g) ?? []) {
    if (stop.has(word)) continue;
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6)
    .map(([word]) => word);
}

/** Extracts only the storyteller's own words from a "Q: ...\nA: ..." block,
 * dropping the questions and any skipped answers, so nothing that looks like
 * an interview transcript ends up in the narrative. */
function answersOnly(text) {
  return text
    .split(/\r?\n/)
    .filter((line) => /^\s*A\s*:/i.test(line))
    .map((line) => line.replace(/^\s*A\s*:\s*/i, "").trim())
    .filter((line) => line && !/^\(skipped\)$/i.test(line))
    .join(" ");
}

function buildDraft(story, round1, round2) {
  const parts = sentences(story);
  const extra = sentences(`${answersOnly(round1)} ${answersOnly(round2)}`.trim());
  const topic = keywords(story)[0] ?? "the story";

  const orientation = parts[0] ?? story.trim();
  const complication = parts[1] ?? extra[0] ?? "";
  const response = parts[2] ?? extra[1] ?? "";
  const resolution = parts.slice(3).join(" ") || extra[2] || "";
  const reflection = extra.slice(3).join(" ") || extra[3] || "";

  const fullStory = [orientation, complication, response, resolution, reflection]
    .map((section) => section.trim())
    .filter(Boolean)
    .join("\n\n");

  const titleWords = (sentences(fullStory)[0] ?? `A story about ${topic}`)
    .split(" ")
    .filter(Boolean)
    .slice(0, 10);
  const title = titleWords.join(" ") || `A story about ${topic}`;

  return {
    title,
    orientation,
    complication,
    response,
    resolution,
    reflection,
    full_story: fullStory,
  };
}

function respond(body) {
  const { session_id: id, form_stage: stage, story_text: storyText, answers_text: answersText } = body;
  const state = session(id);

  if (stage === "initial_story") {
    state.initialStory = String(storyText ?? "");
    const words = state.initialStory.trim().split(/\s+/).filter(Boolean).length;
    const topic = keywords(state.initialStory)[0] ?? "this";

    // A long, already-complete story goes straight to a draft, which is the
    // "AI says the draft is ready after the first round" path.
    if (words >= 120) {
      return {
        stage: "draft_ready",
        round_number: 1,
        followup_questions: [],
        personal_story_draft: buildDraft(state.initialStory, "", ""),
        closing_message:
          "You gave a lot of detail, so the draft is ready for you to read and change.",
        identifiable_info_detected: false,
        identifiable_info_notes: null,
        requires_human_review: false,
        review_reason: null,
      };
    }

    return {
      stage: "followup",
      round_number: 1,
      followup_questions: [
        `You mentioned ${topic}. What was happening around you at that time?`,
        `What changed for you once ${topic} started?`,
        `Who else was part of this, and what did they do?`,
        `What would you want someone reading this to understand?`,
      ],
      personal_story_draft: null,
      closing_message: null,
      identifiable_info_detected: false,
      identifiable_info_notes: null,
      requires_human_review: false,
      review_reason: null,
    };
  }

  if (stage === "round1_answers") {
    state.round1 = String(answersText ?? "");
    const topic = keywords(`${state.initialStory} ${state.round1}`)[0] ?? "this";
    return {
      stage: "followup",
      round_number: 2,
      followup_questions: [
        `Looking back, what do you think helped most with ${topic}?`,
        `Is there anything still unresolved that you want on the record?`,
        `Anything else that should be added?`,
      ],
      personal_story_draft: null,
      closing_message: null,
      identifiable_info_detected: false,
      identifiable_info_notes: null,
      requires_human_review: false,
      review_reason: null,
    };
  }

  if (stage === "round2_answers") {
    state.round2 = String(answersText ?? "");
    return {
      stage: "draft_ready",
      round_number: 2,
      followup_questions: [],
      personal_story_draft: buildDraft(state.initialStory, state.round1, state.round2),
      closing_message:
        "Your draft is ready. Read it, change anything that does not sound like you, and decide what happens next.",
      identifiable_info_detected: false,
      identifiable_info_notes: null,
      requires_human_review: false,
      review_reason: null,
    };
  }

  return { error: `Unknown form_stage: ${stage}` };
}

const server = createServer((req, res) => {
  if (req.method !== "POST") {
    res.writeHead(405, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  let raw = "";
  req.on("data", (chunk) => {
    raw += chunk;
  });
  req.on("end", () => {
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Invalid JSON" }));
      return;
    }

    const result = respond(body);
    console.log(
      `[stub] stage=${body.form_stage} session=${body.session_id} -> ${result.stage ?? "error"}`,
    );
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(result));
  });
});

server.listen(PORT, () => {
  console.log(`[stub] n8n story-intake stand-in listening on http://127.0.0.1:${PORT}`);
});
