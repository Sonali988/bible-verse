export type CrusadeEnglishCase = "all-caps" | "sentence";

export const DEFAULT_CRUSADE_ENGLISH_CASE: CrusadeEnglishCase = "all-caps";

export function isCrusadeEnglishCase(raw: unknown): raw is CrusadeEnglishCase {
  return raw === "all-caps" || raw === "sentence";
}

export function normalizeCrusadeEnglishCase(raw: unknown): CrusadeEnglishCase {
  return isCrusadeEnglishCase(raw) ? raw : DEFAULT_CRUSADE_ENGLISH_CASE;
}

export function formatCrusadeEnglishVerse(
  text: string,
  englishCase: CrusadeEnglishCase,
): string {
  const trimmed = text.trim();
  if (!trimmed || englishCase === "sentence") return trimmed;
  return trimmed.toUpperCase();
}

export function crusadeEnglishBodyTransform(
  englishCase: CrusadeEnglishCase,
): "uppercase" | "none" {
  return englishCase === "all-caps" ? "uppercase" : "none";
}