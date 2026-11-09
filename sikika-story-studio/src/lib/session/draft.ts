import { SCAFFOLD_SECTIONS, type DraftSections } from "./types";

/**
 * Strips interview-style artifacts ("Q: ...", "A: ...", "(skipped)") that can
 * leak into AI output (from either the mock stub or a misbehaving n8n
 * response) so the storyteller always sees flowing prose, never a raw
 * transcript.
 */
const PLACEHOLDER_PATTERN =
  /\b(not provided|not specified|n\/a|unknown|no answer given|question skipped)\b\.?/gi;

export function stripInterviewArtifacts(text: string): string {
  return text
    .split(/\r?\n/)
    .filter((line) => !/^\s*(Q|A|Question|Answer)\s*:/i.test(line))
    .join("\n")
    .replace(/\(skipped\)/gi, "")
    .replace(PLACEHOLDER_PATTERN, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function joinDraftSections(draft: DraftSections): string {
  const parts = SCAFFOLD_SECTIONS.map((section) =>
    stripInterviewArtifacts(draft[section]),
  ).filter((text) => text.length > 0);
  return parts.join("\n\n");
}

/**
 * Derives a short headline from a narrative when no AI-provided title is
 * available, e.g. "Water Shortage In Block 3" from the story's first
 * sentence.
 */
export function deriveTitleFromStory(text: string): string {
  const clean = stripInterviewArtifacts(text).replace(/\s+/g, " ").trim();
  if (!clean) return "Untitled story";
  const firstSentence = clean.split(/(?<=[.!?])\s/)[0] ?? clean;
  const words = firstSentence.split(" ").filter(Boolean).slice(0, 12);
  return words.join(" ") || "Untitled story";
}

/**
 * Builds a short excerpt (first 2-3 sentences) for feed card previews,
 * truncated with an ellipsis when the story continues beyond it.
 */
export function excerptFor(text: string, sentenceCount = 3): string {
  const clean = stripInterviewArtifacts(text).replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const sentences = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
  const preview = sentences.slice(0, sentenceCount).join(" ");
  return sentences.length > sentenceCount ? `${preview.trim()}...` : preview;
}

export function readingMinutesFor(text: string): number {
  if (!text.trim()) return 1;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
