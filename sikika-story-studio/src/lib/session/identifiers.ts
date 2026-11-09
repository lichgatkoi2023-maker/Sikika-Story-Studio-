import type { IdentifierCategory, IdentifierMatch } from "./types";

type Rule = {
  category: IdentifierCategory;
  label: string;
  pattern: RegExp;
};

const RULES: Rule[] = [
  {
    category: "email_address",
    label: "Email address",
    pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
  },
  {
    category: "phone_number",
    label: "Phone number",
    pattern: /(?:\+?\d[\d\s().-]{7,}\d)/g,
  },
  {
    category: "case_number",
    label: "Case or file number",
    pattern:
      /\b(?:case|file|ref|reference|reg|registration)\s*(?:no\.?|number|#)?\s*[:#-]?\s*[A-Z0-9][A-Z0-9/-]{3,}\b/gi,
  },
  {
    category: "camp_block_zone",
    label: "Camp block or zone",
    pattern:
      /\b(?:block|zone|village|section)\s*(?:no\.?|number|#)?\s*[A-Z0-9]{1,4}\b/gi,
  },
  {
    category: "exact_address",
    label: "Exact address or house number",
    pattern:
      /\b(?:house|plot|door|room|gate|street|road|avenue)\s*(?:no\.?|number|#)?\s*[A-Z0-9]{1,6}\b/gi,
  },
  {
    category: "clinic_or_school",
    label: "Named clinic, hospital or school",
    pattern:
      /\b[A-Z][A-Za-z'’-]*(?:\s+[A-Z][A-Za-z'’-]*){0,3}\s+(?:Clinic|Hospital|Health\s+Centre|Health\s+Center|School|Academy|College|Church|Mosque)\b/g,
  },
  {
    category: "named_location",
    label: "Named location",
    pattern:
      /\b(?:Kakuma|Kalobeyei|Dadaab|Nairobi|Lodwar|Turkana|Lokichogio|Kakuma\s+\d)\b/gi,
  },
  {
    category: "person_name",
    label: "Possible person name",
    pattern:
      /\bmy\s+(?:name\s+is|son|daughter|husband|wife|brother|sister|mother|father|neighbour|neighbor|friend)\s+[A-Z][a-z'’-]{2,}\b/gi,
  },
];

export function detectIdentifiers(text: string): IdentifierMatch[] {
  if (!text.trim()) return [];

  const matches: IdentifierMatch[] = [];
  const claimed: Array<[number, number]> = [];

  for (const rule of RULES) {
    const pattern = new RegExp(rule.pattern.source, rule.pattern.flags);
    let result: RegExpExecArray | null;

    while ((result = pattern.exec(text)) !== null) {
      const value = result[0];
      const start = result.index;
      const end = start + value.length;

      if (value.trim().length < 3) continue;
      if (claimed.some(([s, e]) => start < e && end > s)) continue;

      claimed.push([start, end]);
      matches.push({
        id: `${rule.category}-${start}-${end}`,
        category: rule.category,
        label: rule.label,
        value,
        start,
        end,
      });
    }
  }

  return matches.sort((a, b) => a.start - b.start);
}

const LOCATION_CATEGORIES: IdentifierCategory[] = [
  "exact_address",
  "camp_block_zone",
  "clinic_or_school",
  "named_location",
];

/**
 * Replaces exact-location identifiers with a generic phrase. This is only
 * ever applied when the storyteller explicitly chose to generalise their
 * location (see LocationChoice) — it must never run automatically.
 */
export function generalizeLocations(
  text: string,
  matches: IdentifierMatch[],
): string {
  const relevant = matches
    .filter((match) => LOCATION_CATEGORIES.includes(match.category))
    .sort((a, b) => a.start - b.start);

  if (relevant.length === 0) return text;

  let result = "";
  let cursor = 0;
  for (const match of relevant) {
    result += text.slice(cursor, match.start);
    result += "the area";
    cursor = match.end;
  }
  result += text.slice(cursor);
  return result;
}

export function groupMatchesByCategory(
  matches: IdentifierMatch[],
): Array<{ category: IdentifierCategory; label: string; values: string[] }> {
  const grouped = new Map<
    IdentifierCategory,
    { category: IdentifierCategory; label: string; values: string[] }
  >();

  for (const match of matches) {
    const existing = grouped.get(match.category);
    if (existing) {
      if (!existing.values.includes(match.value)) existing.values.push(match.value);
    } else {
      grouped.set(match.category, {
        category: match.category,
        label: match.label,
        values: [match.value],
      });
    }
  }

  return Array.from(grouped.values());
}
