import type { ExportVariant } from "../export/exportVariant";
import type { VersePage } from "../bible/types";
import type { CrusadeLanguages } from "./crusadeLanguages";
import type { VerseBlockOrder } from "./verseBlockOrder";
import { formatReference, formatReferenceAbbrev } from "./referenceParser";
function sanitizeFileName(s: string): string {
  return s.replace(/[^\w\u0900-\u0fff-]+/g, "_").replace(/_+/g, "_").slice(0, 120);
}

function labelAbbrev(label: string): string {
  const trimmed = label.trim();
  if (trimmed.length >= 2) return trimmed.slice(0, 2).toLowerCase();
  return (trimmed || "xx").toLowerCase();
}

export function versionFileSuffix(
  englishLabel: string,
  hindiLabel: string,
  verseBlockOrder: VerseBlockOrder,
  crusadeLanguages: CrusadeLanguages = "en-first",
): string {
  const en = labelAbbrev(englishLabel);
  const hi = labelAbbrev(hindiLabel);
  if (verseBlockOrder === "hi-only") return hi;
  if (verseBlockOrder === "en-only") return en;
  if (verseBlockOrder === "crusade") {
    if (crusadeLanguages === "en-only") return `${en}-crusade`;
    if (crusadeLanguages === "hi-only") return `${hi}-crusade`;
    if (crusadeLanguages === "en-first") return `${en}-${hi}-crusade`;
    return `${hi}-${en}-crusade`;
  }
  return verseBlockOrder === "en-first" ? `${en}-${hi}` : `${hi}-${en}`;
}

/** @deprecated Use {@link versionFileSuffix} — versions are now at the end of the name. */
export const versionFilePrefix = versionFileSuffix;

export function datedZipFileName(suffix: string): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}-${suffix}.zip`;
}

export function exportPngFileName(
  page: VersePage,
  variant: ExportVariant,
  fallbackEnglishLabel: string,
  fallbackHindiLabel: string,
  verseBlockOrder: VerseBlockOrder,
  includeVariant = true,
  useBookAbbrev = false,
  crusadeLanguages: CrusadeLanguages = "en-first",
): string {
  if (page.declaration) {
    const stem = `dec-${page.ref.verse}`;
    return includeVariant ? `${stem}-${variant}.png` : `${stem}.png`;
  }
  const englishLabel = page.versionLabelEn ?? fallbackEnglishLabel;
  const hindiLabel = page.versionLabelHi ?? fallbackHindiLabel;
  const versions = versionFileSuffix(
    englishLabel,
    hindiLabel,
    verseBlockOrder,
    crusadeLanguages,
  );
  const refLabel = useBookAbbrev
    ? formatReferenceAbbrev(page.ref)
    : formatReference(page.ref);
  const stem = `${sanitizeFileName(refLabel)}-${versions}`;
  return includeVariant ? `${stem}-${variant}.png` : `${stem}.png`;
}

/** Ensure unique names within one export batch (ZIP or multi-download). */
export function uniqueExportPngFileNames(
  pages: VersePage[],
  variant: ExportVariant,
  fallbackEnglishLabel: string,
  fallbackHindiLabel: string,
  verseBlockOrder: VerseBlockOrder,
  includeVariant = true,
  useBookAbbrev = false,
  crusadeLanguages: CrusadeLanguages = "en-first",
): string[] {
  const seen = new Map<string, number>();
  return pages.map((page) => {
    const base = exportPngFileName(
      page,
      variant,
      fallbackEnglishLabel,
      fallbackHindiLabel,
      verseBlockOrder,
      includeVariant,
      useBookAbbrev,
      crusadeLanguages,
    );
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    if (count === 0) return base;
    const stem = base.slice(0, -".png".length);
    if (includeVariant) {
      const suffix = `-${variant}`;
      if (stem.endsWith(suffix)) {
        return `${stem.slice(0, -suffix.length)}_${count + 1}${suffix}.png`;
      }
    }
    return `${stem}_${count + 1}.png`;
  });
}