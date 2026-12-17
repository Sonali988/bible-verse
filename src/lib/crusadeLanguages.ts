import type { VerseBlockOrder } from "./verseBlockOrder";

/** Language stack. Shared by Service mode and Crusade mode. */
export type CrusadeLanguages = Exclude<VerseBlockOrder, "crusade">;

export const DEFAULT_CRUSADE_LANGUAGES: CrusadeLanguages = "en-first";

export function isCrusadeLanguages(raw: unknown): raw is CrusadeLanguages {
  return (
    raw === "hi-first" ||
    raw === "en-first" ||
    raw === "hi-only" ||
    raw === "en-only"
  );
}

/** Accepts the current stack values and the older both / en / hi choices. */
export function normalizeCrusadeLanguages(raw: unknown): CrusadeLanguages {
  if (isCrusadeLanguages(raw)) return raw;
  if (raw === "en") return "en-only";
  if (raw === "hi") return "hi-only";
  if (raw === "both") return "en-first";
  return DEFAULT_CRUSADE_LANGUAGES;
}

/** Language stack shown on cards: Crusade mode keeps its own value, Service mode mirrors the verse order. */
export function activeCardLanguages(
  order: VerseBlockOrder,
  crusadeLanguages: CrusadeLanguages,
): CrusadeLanguages {
  return order === "crusade" ? crusadeLanguages : order;
}

export function crusadeShowsEnglish(languages: CrusadeLanguages): boolean {
  return languages !== "hi-only";
}

export function crusadeShowsHindi(languages: CrusadeLanguages): boolean {
  return languages !== "en-only";
}

/** Hindi title and verse sit above English. */
export function crusadeHindiAbove(languages: CrusadeLanguages): boolean {
  return languages === "hi-first" || languages === "hi-only";
}
