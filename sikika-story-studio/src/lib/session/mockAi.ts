// NOTE: The question/draft mocks below are no longer used by the live flow; buildMockLeadSheet remains in use as a local redaction helper.
import { detectIdentifiers } from "./identifiers";
import type {
  DraftSections,
  FollowUpQuestion,
  LeadSheet,
  ScaffoldSection,
} from "./types";

export const MOCK_ROUND_1_QUESTIONS: FollowUpQuestion[] = [
  {
    id: "q1-1",
    round: 1,
    text: "You can take your time here. Is there a moment in what you wrote that you would like to say a little more about?",
  },
  {
    id: "q1-2",
    round: 1,
    text: "Who else was part of this, if anyone? You can describe them without giving names.",
  },
  {
    id: "q1-3",
    round: 1,
    text: "What was happening around you at the time that someone outside your community might not know about?",
  },
];

export const MOCK_ROUND_2_QUESTIONS: FollowUpQuestion[] = [
  {
    id: "q2-1",
    round: 2,
    text: "Is there anything you wrote that you would like to leave out of the draft?",
  },
  {
    id: "q2-2",
    round: 2,
    text: "If someone reads this later, what would you want them to understand?",
  },
];

const SECTION_ORDER: ScaffoldSection[] = [
  "orientation",
  "complication",
  "response",
  "resolution",
  "reflection",
];

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

export function buildMockDraft(
  storyText: string,
  answers: { answer: string | null; skipped: boolean }[],
): DraftSections {
  const sentences = splitSentences(storyText);
  const answered = answers
    .filter((entry) => !entry.skipped && entry.answer)
    .map((entry) => entry.answer as string);

  const draft: DraftSections = {
    orientation: "",
    complication: "",
    response: "",
    resolution: "",
    reflection: "",
  };

  if (sentences.length === 0) {
    return draft;
  }

  const third = Math.max(1, Math.ceil(sentences.length / 3));
  draft.orientation = sentences.slice(0, third).join(" ");
  draft.complication = sentences.slice(third, third * 2).join(" ");
  draft.response = sentences.slice(third * 2).join(" ");

  if (answered.length > 0) {
    draft.resolution = answered[0];
  }
  if (answered.length > 1) {
    draft.reflection = answered.slice(1).join(" ");
  }

  return draft;
}

export function draftIsEmpty(draft: DraftSections): boolean {
  return SECTION_ORDER.every((section) => !draft[section].trim());
}

function redactText(text: string): { text: string; count: number } {
  const matches = detectIdentifiers(text);
  if (matches.length === 0) return { text, count: 0 };

  let result = "";
  let cursor = 0;
  for (const match of matches) {
    result += text.slice(cursor, match.start);
    result += `[${match.label.toLowerCase()} removed]`;
    cursor = match.end;
  }
  result += text.slice(cursor);
  return { text: result, count: matches.length };
}

export function buildMockLeadSheet(draft: DraftSections): LeadSheet {
  // The storyteller's approved narrative is passed in as `orientation`, so the
  // summary falls back to it when the other sections are empty.
  const summarySource = [
    draft.complication,
    draft.response,
    draft.reflection,
    draft.orientation,
  ]
    .filter((section) => section.trim())
    .join(" ");
  const topicSource = draft.orientation || draft.complication || "";

  const redactedSummary = redactText(summarySource || "No summary available.");
  const redactedTopic = redactText(
    splitSentences(topicSource)[0] ?? "Not specified by the storyteller.",
  );

  return {
    label: "Unverified Story Lead — Requires Independent Reporting",
    aiAssistedNote:
      "This lead sheet was organised by an AI assistant from the storyteller's own words. It has not been editorially verified.",
    summary: redactedSummary.text,
    topic: redactedTopic.text,
    redactedCount: redactedSummary.count + redactedTopic.count,
    generatedAt: new Date().toISOString(),
  };
}
