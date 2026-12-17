import type { LayoutSpec, Rect } from "../bible/types";

export type VerseBlockOrder =
  | "hi-first"
  | "en-first"
  | "hi-only"
  | "en-only"
  | "crusade";

export const DEFAULT_VERSE_BLOCK_ORDER: VerseBlockOrder = "hi-first";

const VERSE_BLOCK_ORDERS: readonly VerseBlockOrder[] = [
  "hi-first",
  "en-first",
  "hi-only",
  "en-only",
  "crusade",
];

export function isVerseBlockOrder(raw: unknown): raw is VerseBlockOrder {
  return (
    typeof raw === "string" &&
    (VERSE_BLOCK_ORDERS as readonly string[]).includes(raw)
  );
}

export function normalizeVerseBlockOrder(raw: unknown): VerseBlockOrder {
  return isVerseBlockOrder(raw) ? raw : DEFAULT_VERSE_BLOCK_ORDER;
}

export function isCrusadeOrder(order: VerseBlockOrder): boolean {
  return order === "crusade";
}

export function isSingleLanguageOrder(
  order: VerseBlockOrder,
): order is "hi-only" | "en-only" {
  return order === "hi-only" || order === "en-only";
}

/** Live output keeps the standard card when Resolume uses crusade, using the chosen language stack. */
export function liveVerseBlockOrder(
  order: VerseBlockOrder,
  whenCrusade: Exclude<VerseBlockOrder, "crusade"> = "hi-first",
): VerseBlockOrder {
  return order === "crusade" ? whenCrusade : order;
}

export function visibleVerseScript(
  order: VerseBlockOrder,
): "hi" | "en" | "both" {
  if (order === "hi-only") return "hi";
  if (order === "en-only") return "en";
  if (order === "crusade") return "both";
  return "both";
}

/** Resolume hi-only / en-only: shorter band so type stays LED-friendly (Live uses full span). */
export const RESOLUME_SINGLE_LANGUAGE_BODY_HEIGHT_RATIO = 0.58;

/** Live + Resolume: one language uses both verse body bands (bilingual layout). */
export function expandedVerseBodyRect(
  layout: LayoutSpec,
  script: "hi" | "en",
  compact = false,
): Rect {
  const top = layout.bodyHi.y;
  const bottom = layout.bodyEn.y + layout.bodyEn.height;
  const fullHeight = Math.max(24, bottom - top);
  const height = compact
    ? Math.max(
        24,
        Math.round(fullHeight * RESOLUME_SINGLE_LANGUAGE_BODY_HEIGHT_RATIO),
      )
    : fullHeight;
  const base = script === "hi" ? layout.bodyHi : layout.bodyEn;
  return {
    x: base.x,
    y: top,
    width: base.width,
    height,
  };
}

export type VerseBodyRectOptions = {
  /** Shorter Resolume box for hi-only / en-only (see {@link RESOLUME_SINGLE_LANGUAGE_BODY_HEIGHT_RATIO}). */
  resolumeSingleLanguageCompact?: boolean;
};

/** Upper verse slot in layout (bodyHi rect); lower slot is bodyEn. */
export function verseBodyRect(
  layout: LayoutSpec,
  script: "hi" | "en",
  order: VerseBlockOrder,
  options?: VerseBodyRectOptions,
): Rect {
  const compact = options?.resolumeSingleLanguageCompact === true;
  if (order === "hi-only") {
    return script === "hi"
      ? expandedVerseBodyRect(layout, "hi", compact)
      : { x: 0, y: 0, width: 0, height: 0 };
  }
  if (order === "en-only") {
    return script === "en"
      ? expandedVerseBodyRect(layout, "en", compact)
      : { x: 0, y: 0, width: 0, height: 0 };
  }

  const upper = layout.bodyHi;
  const lower = layout.bodyEn;
  if (order === "hi-first") {
    return script === "hi" ? upper : lower;
  }
  return script === "en" ? upper : lower;
}

export function verseTitleRect(
  layout: LayoutSpec,
  script: "hi" | "en",
  order: VerseBlockOrder,
): Rect {
  if (order === "hi-only") {
    return script === "hi"
      ? layout.titleHi
      : { x: 0, y: 0, width: 0, height: 0 };
  }
  if (order === "en-only") {
    if (script !== "en") {
      return { x: 0, y: 0, width: 0, height: 0 };
    }
    // Top title band so the verse can use the full column below.
    return {
      ...layout.titleEn,
      x: layout.titleHi.x,
      y: layout.titleHi.y,
      width: layout.titleHi.width,
    };
  }

  const upper = layout.titleHi;
  const lower = layout.titleEn;
  if (order === "hi-first") {
    return script === "hi" ? upper : lower;
  }
  return script === "en" ? upper : lower;
}

export type LiveCardBlockKind = "titleHi" | "bodyHi" | "titleEn" | "bodyEn";

export function liveCardBlockSequence(
  order: VerseBlockOrder,
  whenCrusade: Exclude<VerseBlockOrder, "crusade"> = "hi-first",
): LiveCardBlockKind[] {
  const liveOrder = liveVerseBlockOrder(order, whenCrusade);
  if (liveOrder === "hi-only") return ["titleHi", "bodyHi"];
  if (liveOrder === "en-only") return ["titleEn", "bodyEn"];
  return liveOrder === "en-first"
    ? ["titleEn", "bodyEn", "titleHi", "bodyHi"]
    : ["titleHi", "bodyHi", "titleEn", "bodyEn"];
}

export function liveCardRect(
  layout: LayoutSpec,
  kind: LiveCardBlockKind,
  order: VerseBlockOrder,
  whenCrusade: Exclude<VerseBlockOrder, "crusade"> = "hi-first",
): Rect {
  const liveOrder = liveVerseBlockOrder(order, whenCrusade);
  switch (kind) {
    case "titleHi":
      return verseTitleRect(layout, "hi", liveOrder);
    case "titleEn":
      return verseTitleRect(layout, "en", liveOrder);
    case "bodyHi":
      return verseBodyRect(layout, "hi", liveOrder);
    case "bodyEn":
      return verseBodyRect(layout, "en", liveOrder);
  }
}