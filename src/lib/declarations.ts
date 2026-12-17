import { newId } from "./id";

export type DeclarationSentence = { en: string; hi: string };

export type DeclarationPerCard = "auto" | 1 | 2 | 3;

/** A named set of declarations stored for future services. */
export type DeclarationTopic = {
  id: string;
  name: string;
  sentences: DeclarationSentence[];
  /** Optional unnumbered last block, e.g. "in Jesus Name! Amen!". */
  closingEn: string;
  closingHi: string;
  perCard: DeclarationPerCard;
  createdAt: number;
};

/** Declaration payload carried by a queue card. */
export type PageDeclaration = {
  topic: string;
  sentences: DeclarationSentence[];
  /** The closing block card (rendered without italic verse styling). */
  closing?: boolean;
};

/** Placeholder `VerseRef.bookId` used by declaration cards (labelled `dec-N`). */
export const DECLARATION_BOOK_ID = "dec";

export const MAX_SENTENCES_PER_CARD = 3;

const NUMBER_PREFIX = /^\s*[\d०-९]+\s*[.)]\s*/;

function tidy(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Split pasted declarations into sentences. Numbering (`1.`, `2)`) is removed.
 * Text after the numbered list (separated by a blank line) is returned as `trailing`.
 * Without numbering, blank lines separate the sentences.
 */
export function parseDeclarationText(raw: string): {
  items: string[];
  trailing: string;
} {
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  const numbered = lines.some((line) => NUMBER_PREFIX.test(line));

  if (!numbered) {
    const items = raw
      .replace(/\r\n?/g, "\n")
      .split(/\n\s*\n/)
      .map(tidy)
      .filter(Boolean);
    return { items, trailing: "" };
  }

  const items: string[] = [];
  const trailing: string[] = [];
  let current: string[] | null = null;
  const flush = () => {
    if (current) items.push(tidy(current.join(" ")));
    current = null;
  };
  for (const line of lines) {
    const text = line.trim();
    if (NUMBER_PREFIX.test(line)) {
      flush();
      current = [line.replace(NUMBER_PREFIX, "").trim()];
      continue;
    }
    if (!text) {
      flush();
      continue;
    }
    if (current) current.push(text);
    else if (items.length > 0) trailing.push(text);
  }
  flush();
  return { items: items.filter(Boolean), trailing: tidy(trailing.join(" ")) };
}

export function pairSentences(en: string[], hi: string[]): DeclarationSentence[] {
  const count = Math.max(en.length, hi.length);
  return Array.from({ length: count }, (_, i) => ({
    en: en[i] ?? "",
    hi: hi[i] ?? "",
  }));
}

/** Plain text for editing a stored topic (one sentence per paragraph). */
export function topicText(topic: DeclarationTopic, lang: "en" | "hi"): string {
  return topic.sentences
    .map((s) => s[lang])
    .filter((t) => t.trim())
    .join("\n\n");
}

const TRAILING_REFERENCE = /^([\s\S]*?\S)\s*(\([^()]*\d[^()]*\)[.!।]?)\s*$/;

/** Split a trailing `(Psalm 1:3)` style note so it can be shown in italics. */
export function splitTrailingReference(text: string): {
  main: string;
  ref: string | null;
} {
  const trimmed = text.trim();
  const match = TRAILING_REFERENCE.exec(trimmed);
  if (!match) return { main: trimmed, ref: null };
  return { main: match[1]!, ref: match[2]! };
}

export function isDeclarationPerCard(raw: unknown): raw is DeclarationPerCard {
  return raw === "auto" || raw === 1 || raw === 2 || raw === 3;
}

export function createDeclarationTopic(input: {
  name: string;
  sentences: DeclarationSentence[];
  closingEn: string;
  closingHi: string;
  perCard: DeclarationPerCard;
}): DeclarationTopic {
  return {
    id: newId(),
    name: input.name.trim().slice(0, 120) || "Declarations",
    sentences: input.sentences,
    closingEn: input.closingEn.trim(),
    closingHi: input.closingHi.trim(),
    perCard: input.perCard,
    createdAt: Date.now(),
  };
}

export function normalizeDeclarationTopics(raw: unknown): DeclarationTopic[] {
  if (!Array.isArray(raw)) return [];
  const out: DeclarationTopic[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const row = item as Partial<DeclarationTopic>;
    if (typeof row.id !== "string" || !row.id.trim()) continue;
    const sentences = Array.isArray(row.sentences)
      ? row.sentences
          .map((s) => ({
            en: typeof s?.en === "string" ? s.en : "",
            hi: typeof s?.hi === "string" ? s.hi : "",
          }))
          .filter((s) => s.en.trim() || s.hi.trim())
      : [];
    out.push({
      id: row.id,
      name:
        typeof row.name === "string" && row.name.trim()
          ? row.name.trim().slice(0, 120)
          : "Declarations",
      sentences,
      closingEn: typeof row.closingEn === "string" ? row.closingEn : "",
      closingHi: typeof row.closingHi === "string" ? row.closingHi : "",
      perCard: isDeclarationPerCard(row.perCard) ? row.perCard : "auto",
      createdAt:
        typeof row.createdAt === "number" && Number.isFinite(row.createdAt)
          ? row.createdAt
          : Date.now(),
    });
  }
  return out.sort((a, b) => a.createdAt - b.createdAt);
}
