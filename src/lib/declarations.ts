import { newId } from "./id";

export type DeclarationSentence = { en: string; hi: string };

export type DeclarationPerCard = "auto" | 1 | 2 | 3;

/** One bilingual card vs separate Live / Resolume cards per language. */
export type DeclarationLanguageMode = "combined" | "split";

export type DeclarationCardLanguage = "both" | "hi" | "en";

/** A named set of declarations stored for future services. */
export type DeclarationTopic = {
  id: string;
  name: string;
  sentences: DeclarationSentence[];
  /** Optional unnumbered last block, e.g. "in Jesus Name! Amen!". */
  closingEn: string;
  closingHi: string;
  perCard: DeclarationPerCard;
  /** `split`: Hindi and English export as separate cards with the same declaration number. */
  languageMode: DeclarationLanguageMode;
  createdAt: number;
};

/** Declaration payload carried by a queue card. */
export type PageDeclaration = {
  topic: string;
  sentences: DeclarationSentence[];
  /** The closing block card (rendered without italic verse styling). */
  closing?: boolean;
  /** 1-based index within the topic (shared by EN/HI when split). */
  declarationNumber?: number;
  language?: DeclarationCardLanguage;
};

export function pageDeclarationNumber(
  declaration: PageDeclaration,
  ref: { verse: number },
): number {
  return declaration.declarationNumber ?? ref.verse;
}

export function pageDeclarationLanguage(
  declaration: PageDeclaration,
): DeclarationCardLanguage {
  return declaration.language ?? "both";
}

export function isDeclarationLanguageMode(
  raw: unknown,
): raw is DeclarationLanguageMode {
  return raw === "combined" || raw === "split";
}

export function normalizeDeclarationLanguageMode(
  raw: unknown,
): DeclarationLanguageMode {
  return isDeclarationLanguageMode(raw) ? raw : "combined";
}

function sentencesForLanguage(
  sentences: DeclarationSentence[],
  language: "hi" | "en",
): DeclarationSentence[] {
  return sentences.map((s) =>
    language === "en"
      ? { en: s.en, hi: "" }
      : { en: "", hi: s.hi },
  );
}

function blockHasLanguage(
  sentences: DeclarationSentence[],
  language: "hi" | "en",
): boolean {
  return sentences.some((s) => s[language].trim().length > 0);
}

type DeclarationBlockInput = Pick<
  PageDeclaration,
  "topic" | "sentences" | "closing"
>;

/** Turn packed groups (and optional closing) into queue cards. */
export function expandDeclarationBlocks(
  blocks: DeclarationBlockInput[],
  languageMode: DeclarationLanguageMode,
): PageDeclaration[] {
  const out: PageDeclaration[] = [];
  let declarationNumber = 1;
  for (const block of blocks) {
    if (languageMode === "split") {
      if (blockHasLanguage(block.sentences, "en")) {
        out.push({
          ...block,
          declarationNumber,
          language: "en",
          sentences: sentencesForLanguage(block.sentences, "en"),
        });
      }
      if (blockHasLanguage(block.sentences, "hi")) {
        out.push({
          ...block,
          declarationNumber,
          language: "hi",
          sentences: sentencesForLanguage(block.sentences, "hi"),
        });
      }
    } else {
      out.push({
        ...block,
        declarationNumber,
        language: "both",
      });
    }
    declarationNumber += 1;
  }
  return out;
}

export function declarationExportStem(page: {
  ref: { verse: number };
  declaration: PageDeclaration;
}): string {
  const d = page.declaration;
  const n = String(pageDeclarationNumber(d, page.ref)).padStart(2, "0");
  const langCode = pageDeclarationLanguage(d);
  const lang =
    langCode === "hi" ? "HI" : langCode === "en" ? "EN" : "bilingual";
  return d.closing
    ? `Declaration-${n}-closing-${lang}`
    : `Declaration-${n}-${lang}`;
}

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
  languageMode?: DeclarationLanguageMode;
}): DeclarationTopic {
  return {
    id: newId(),
    name: input.name.trim().slice(0, 120) || "Declarations",
    sentences: input.sentences,
    closingEn: input.closingEn.trim(),
    closingHi: input.closingHi.trim(),
    perCard: input.perCard,
    languageMode: normalizeDeclarationLanguageMode(input.languageMode),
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
      languageMode: normalizeDeclarationLanguageMode(row.languageMode),
      createdAt:
        typeof row.createdAt === "number" && Number.isFinite(row.createdAt)
          ? row.createdAt
          : Date.now(),
    });
  }
  return out.sort((a, b) => a.createdAt - b.createdAt);
}
