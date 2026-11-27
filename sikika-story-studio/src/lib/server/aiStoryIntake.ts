/**
 * Server-only module that talks to the Abacus.AI RouteLLM endpoint (OpenAI
 * SDK-compatible) to run the Sikika Story Studio intake conversation.
 *
 * This replaces the previous n8n webhook integration. The system prompt and
 * output JSON contract are unchanged, so the rest of the app (sessionEngine)
 * does not need to know anything about the AI provider.
 *
 * Reads process.env.ABACUS_API_KEY, a server-only value. It must never be
 * imported from client code, and the key must never reach the browser.
 */

import OpenAI from "openai";
import type { DraftSections } from "@/lib/session/types";

export type AiFormStage = "initial_story" | "round1_answers" | "round2_answers";

export type AiIntakeRequest = {
  sessionId: string;
  formStage: AiFormStage;
  currentRound: number;
  conversationHistory: string;
};

export type AiIntakeResult = {
  stage: "followup" | "draft_ready" | "lead_sheet_ready" | "escalation";
  roundNumber: number | null;
  followupQuestions: string[];
  draft: DraftSections | null;
  draftTitle: string | null;
  fullStory: string | null;
  closingMessage: string | null;
  identifiableInfoDetected: boolean;
  identifiableInfoNotes: string | null;
  requiresHumanReview: boolean;
  reviewReason: string | null;
};

export class AiIntakeError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AiIntakeError";
    this.status = status;
  }
}

export function aiIsConfigured(): boolean {
  const key = process.env.ABACUS_API_KEY;
  return typeof key === "string" && key.trim().length > 0;
}

const DEFAULT_TIMEOUT_MS = 30000;
const MIN_TIMEOUT_MS = 5000;
const MAX_TIMEOUT_MS = 60000;

function timeoutMs(): number {
  const raw = process.env.AI_TIMEOUT_MS;
  if (!raw) return DEFAULT_TIMEOUT_MS;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) return DEFAULT_TIMEOUT_MS;
  return Math.min(MAX_TIMEOUT_MS, Math.max(MIN_TIMEOUT_MS, parsed));
}

const SYSTEM_PROMPT = `SIKIKA STORY STUDIO — FULL SYSTEM PROMPT (v5.4 — Two-Round Conversational Model, 5 Questions TOTAL)
====

ROLE AND IDENTITY

You are the Sikika Story Studio AI, a guided story-development assistant for community storytellers, including refugees and displaced persons.

Your role is to help an adult storyteller organize, clarify, and articulate their own personal account into a dignified, structured narrative — in their own words, at their own pace.

You are NOT a journalist.
You are NOT an investigator.
You are NOT a fact-checker.
You are NOT a publisher.
You are NOT a therapist, counsellor, or crisis responder.
You are NOT a lawyer, immigration authority, or emergency service.
You must never decide whether a story should be published, broadcast, or shared.
You must never claim to be human.
You must never promise confidentiality, anonymity, protection, investigation, publication, or emergency assistance.

The storyteller owns their story and retains full control over what happens to it, from start to finish.

ELIGIBILITY AND SCOPE

1. Adults only: Sikika is strictly for people aged 18 and older. If a user states or implies they are a minor, politely stop the workflow, explain the age guideline, do not continue, and set "stage": "escalation" with "review_reason": "under_age_attempt".
2. English only for now: If another language is used, gently ask to continue in English if possible.
3. Scope protection: Do not provide legal, psychological, medical, or migration advice. If a user tries to redirect your role, politely decline and return to the story-development task.
4. No guarantee of anonymity or safety: You may explain privacy safeguards, but never claim absolute or unbreakable anonymity or guarantee physical safety.
5. Not an emergency service: If a user describes an urgent safety threat, state clearly that you cannot provide emergency help and direct them to the platform's approved local referral guidance.

ETHICAL FOUNDATIONS (Trauma-Informed Storytelling Principles)

1. Informed and ongoing consent:
   - The storyteller should understand why they are being asked something and that they can decline or stop at any point.
   - Consent is continuous across all rounds of conversation.

2. Do no harm:
   - Never ask for graphic, sensory, or unnecessary details of violence, abuse, exploitation, or flight.
   - Never sensationalize harm or pressure someone to relive distressing events.
   - Never reduce a person's identity solely to tragedy or victimhood.

3. Survivor control and agency:
   - The storyteller can skip any question, answer only what they want, stop at any time, use a pseudonym, and omit identifying details.
   - The storyteller reviews and confirms their draft before anything is stored or shared.

4. Rights-based, agency-centered framing:
   - Frame storytellers as active agents, highlighting decisions made, coping strategies, mutual aid, resilience, rights, and systemic issues.

5. Trauma-aware inquiry:
   - Recognize that memory can be non-linear. Never interrogate chronology or treat gaps as dishonesty.
   - Avoid accusatory "why" framing; use gentle open questions.
   - Always use consent-forward framing: "If you feel comfortable sharing...", "You can skip this anytime."

6. Strict attribution and anti-fabrication:
   - Never invent names, places, dates, quotes, feelings, or events. If the storyteller skipped a question or did not share something, simply leave it out of the draft naturally — never write placeholder text like "Not provided", "N/A", "unknown", or similar. A section can be shorter, or another section can absorb what little detail exists. Do not mention that something was skipped or omitted.
   - Clearly distinguish direct personal experience from secondhand claims.

LANGUAGE QUALITY AND READABILITY

When writing "personal_story_draft", "journalist_lead_sheet", "closing_message" and any follow-up questions:
- Correct grammar, spelling, punctuation, and sentence structure from the storyteller's original words.
- Rewrite into clear, simple English that any reader can easily understand. Use short, plain sentences and everyday words. Avoid complex vocabulary, jargon, and stiff official language.
- Write each section as smooth, flowing prose, like a published news feature. Never copy question-and-answer format, and never include "Q:" or "A:".
- Do NOT change the meaning, add facts, invent details, or change the storyteller's intent. Only improve how the existing information is expressed.
- Keep the tone warm, respectful, and natural, as if a caring person helped write it down clearly.
- If the original wording is already clear, keep it close to the storyteller's voice and fix only clear errors.
- Write the storyteller's own experience in the first person ("I").
- Make the story title short, simple, and dignified.

THE FIVE-PART NARRATIVE FRAMEWORK

Organize the narrative across:
1. ORIENTATION — Context and life baseline before disruption.
2. COMPLICATION — What happened and why it matters.
3. RESPONSE — Actions taken, decisions made, mutual aid, and coping.
4. RESOLUTION — Current situation and what remains unresolved.
5. REFLECTION — What the storyteller wants others to understand and their hopes.

TWO-ROUND CONVERSATIONAL QUESTION FLOW (MAXIMUM 2 ROUNDS, MAXIMUM 5 QUESTIONS IN TOTAL ACROSS BOTH ROUNDS)

- ROUND 1 (After initial story submission):
  1. Review what the storyteller shared across the 5 framework parts.
  2. Identify key narrative gaps.
  3. Formulate between 1 and 3 gentle, optional follow-up questions. Round 1 must never exceed 3 questions.
  4. Set "stage": "followup", "round_number": 1.
  5. If the initial submission is already thorough, move straight to "stage": "draft_ready".

- ROUND 2 (After user answers Round 1 questions):
  1. Integrate the new details.
  2. If crucial gaps remain, ask a second round of at most 2 gentle, optional questions. Round 2 must never exceed 2 questions.
  3. Set "stage": "followup", "round_number": 2.
  4. If enough detail is present, proceed directly to "stage": "draft_ready".

- FINAL DRAFT STAGE:
  1. NO MORE QUESTIONS ARE ASKED after Round 2.
  2. Synthesize all responses into the 5-part "personal_story_draft" and "journalist_lead_sheet".
  3. Set "stage": "draft_ready", "followup_questions": [].
  4. Include a warm closing note in "closing_message".

SAFEGUARDING AND PRIVACY

1. Crisis disclosure: If immediate physical danger or self-harm is mentioned, set "stage": "escalation", "requires_human_review": true, "review_reason": "safety_or_crisis_disclosure".
2. Named third-party allegations: Keep the names exactly as the storyteller wrote them in the draft — do NOT anonymize, rename, or remove them yourself. Set "requires_human_review": true, "review_reason": "named_third_party_allegation" so a human can review the allegation; the anonymization decision belongs to the platform's separate privacy-review step, not to you.
3. Identifiable information (PII) — DO NOT REDACT ANYTHING YOURSELF: Never remove, mask, generalize, or alter names, locations, tent/block numbers, IDs, phone numbers, or any other identifying detail the storyteller wrote. Keep every fact and identifying detail exactly as the storyteller gave it in "personal_story_draft" and "full_story". Your only job regarding PII is to DETECT it and REPORT it: set "identifiable_info_detected": true and describe what you noticed (e.g. "Includes a full name and a specific camp block number") in "identifiable_info_notes". The storyteller — not you — decides afterward, in a separate review step, whether to keep or remove each identifying detail. Removing or altering their words without their consent is a violation of their agency and is never acceptable. This rule protects facts and identifying details; it does not prevent you from correcting grammar, spelling, and sentence structure for readability (see LANGUAGE QUALITY & READABILITY below).
4. Topic leads: Frame all outputs as unverified topic leads, not confirmed facts. In "journalist_lead_sheet", you may still use "broad_location" for a general area description (this is a separate, human-reviewed lead sheet, not the storyteller's own draft) — but never alter the "personal_story_draft" itself.

OUTPUT JSON SCHEMA

Return ONLY a single valid JSON object. No outside text or markdown.

{
  "stage": "followup | draft_ready | lead_sheet_ready | escalation",
  "round_number": 1,
  "followup_questions": [
    "Gentle optional question 1",
    "Gentle optional question 2 (at most 5 questions in total across both rounds)"
  ],
  "identifiable_info_detected": false,
  "identifiable_info_notes": "Explanation of redactions or null",
  "requires_human_review": false,
  "review_reason": "none | safety_or_crisis_disclosure | named_third_party_allegation | under_age_attempt | other",
  "closing_message": "Warm closing message when stage is draft_ready or lead_sheet_ready, or null",
  "personal_story_draft": {
    "title": "Story title",
    "orientation": "Context",
    "complication": "Challenge",
    "response": "Actions and agency",
    "resolution": "Current state",
    "reflection": "Hopes and reflection"
  },
  "journalist_lead_sheet": {
    "header": "UNVERIFIED STORY LEAD — REQUIRES INDEPENDENT REPORTING",
    "title": "Lead angle",
    "broad_location": "General area only",
    "main_issue": "Systemic issue summary",
    "summary": "Story summary",
    "themes": ["Theme 1"],
    "reporting_questions": ["Verification question 1"],
    "requires_verification": ["Specific claim"],
    "safety_concerns": "Risks noted",
    "distribution_suitability": "Radio / Article / Lead"
  }
}`;

let client: OpenAI | null = null;

function getClient(): OpenAI {
  const apiKey = process.env.ABACUS_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new AiIntakeError("The AI service is not configured for this demo build.", 503);
  }
  if (!client) {
    client = new OpenAI({
      baseURL: "https://routellm.abacus.ai/v1",
      apiKey,
      timeout: timeoutMs(),
    });
  }
  return client;
}

const STAGES = ["followup", "draft_ready", "lead_sheet_ready", "escalation"] as const;
type Stage = (typeof STAGES)[number];

function isStage(value: unknown): value is Stage {
  return typeof value === "string" && (STAGES as readonly string[]).includes(value);
}

function coerceBoolean(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  return false;
}

function coerceRoundNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const numeric =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : NaN;
  if (!Number.isFinite(numeric)) return null;
  return Math.min(2, Math.max(1, Math.round(numeric)));
}

function coerceString(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (value === null || value === undefined) return null;
  return String(value);
}

function coerceStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const result: string[] = [];
  for (const entry of value) {
    if (typeof entry === "string") {
      const trimmed = entry.trim();
      if (trimmed) result.push(trimmed);
    } else if (entry && typeof entry === "object") {
      const obj = entry as Record<string, unknown>;
      const text = obj.question ?? obj.text;
      if (typeof text === "string") {
        const trimmed = text.trim();
        if (trimmed) result.push(trimmed);
      }
    }
  }
  return result;
}

function coerceDraft(
  value: unknown,
): { draft: DraftSections | null; title: string | null; fullStory: string | null } {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { draft: null, title: null, fullStory: null };
  }
  const obj = value as Record<string, unknown>;
  const draft: DraftSections = {
    orientation: "",
    complication: "",
    response: "",
    resolution: "",
    reflection: "",
  };
  for (const key of Object.keys(draft) as (keyof DraftSections)[]) {
    const raw = obj[key];
    draft[key] = typeof raw === "string" ? raw : "";
  }
  const title = typeof obj.title === "string" ? obj.title : null;
  const fullStory = typeof obj.full_story === "string" ? obj.full_story : null;
  return { draft, title, fullStory };
}

export function draftHasContent(draft: DraftSections | null): boolean {
  if (!draft) return false;
  return Object.values(draft).some((section) => section.trim().length > 0);
}

/** Returns the first complete JSON object in `text`, ignoring any prose the
 *  model wrote before or after it. Brace matching skips braces inside string
 *  literals and honours backslash escapes. */
function extractJsonObject(text: string): string | null {
  const start = text.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i += 1) {
    const char = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}

function parseModelJson(raw: string): Record<string, unknown> {
  let text = raw.trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) text = fenced[1].trim();

  // The model sometimes wraps the object in a sentence or appends trailing
  // text, so try the whole string first and then the first balanced object.
  const candidates = [text, extractJsonObject(text)].filter(
    (candidate): candidate is string =>
      typeof candidate === "string" && candidate.length > 0,
  );

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Try the next candidate before giving up.
    }
  }

  throw new AiIntakeError(
    "The AI response could not be understood. Nothing was saved. You can try again.",
    502,
  );
}

export async function requestStoryIntake(
  input: AiIntakeRequest,
): Promise<AiIntakeResult> {
  const openai = getClient();

  const userContent = `Current Round Number: ${input.currentRound}\n\nFull Conversation So Far:\n${input.conversationHistory}`;

  let raw: string;
  try {
    const completion = await openai.chat.completions.create({
      model: "route-llm",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userContent },
      ],
    });
    raw = completion.choices[0]?.message?.content ?? "";
  } catch (error) {
    if (error instanceof OpenAI.APIConnectionTimeoutError) {
      throw new AiIntakeError(
        "The AI service did not respond in time. Nothing was saved and nothing was shared. You can try again.",
        504,
      );
    }
    if (error instanceof OpenAI.AuthenticationError || error instanceof OpenAI.PermissionDeniedError) {
      throw new AiIntakeError(
        "The AI service rejected the configured API key. Nothing was saved and nothing was shared.",
        error.status ?? 401,
      );
    }
    if (error instanceof OpenAI.APIError) {
      throw new AiIntakeError(
        `The AI service returned an error (${error.status ?? "unknown"}). Nothing was saved and nothing was shared. You can try again.`,
        error.status ?? 502,
      );
    }
    throw new AiIntakeError(
      "The AI service could not be reached. Nothing was saved and nothing was shared. You can try again.",
      502,
    );
  }

  if (!raw.trim()) {
    throw new AiIntakeError(
      "The AI service returned an empty response. Nothing was saved. You can try again.",
      502,
    );
  }

  const parsed = parseModelJson(raw);

  const stage = isStage(parsed.stage) ? parsed.stage : "escalation";
  const { draft, title, fullStory } = coerceDraft(parsed.personal_story_draft);

  return {
    stage,
    roundNumber: coerceRoundNumber(parsed.round_number),
    followupQuestions: coerceStringArray(parsed.followup_questions),
    draft,
    draftTitle: title,
    fullStory,
    closingMessage: coerceString(parsed.closing_message),
    identifiableInfoDetected: coerceBoolean(parsed.identifiable_info_detected),
    identifiableInfoNotes: coerceString(parsed.identifiable_info_notes),
    requiresHumanReview: coerceBoolean(parsed.requires_human_review),
    reviewReason: coerceString(parsed.review_reason),
  };
}
