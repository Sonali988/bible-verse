import {
  MAX_VERSE_BODY_FONT_PX,
  type LayoutSpec,
  type Rect,
  type TypographySpec,
  type VersePage,
} from "../bible/types";
import {
  crusadeEnglishBodyTransform,
  type CrusadeEnglishCase,
  formatCrusadeEnglishVerse,
} from "./crusadeEnglishCase";
import {
  crusadeHindiAbove,
  crusadeShowsEnglish,
  crusadeShowsHindi,
  type CrusadeLanguages,
} from "./crusadeLanguages";
import { verseBodyEdgePadding } from "./verseBoxStyle";

/** Max bottom for declaration stacks (upper LED band). */
export const CRUSADE_CONTENT_MAX_HEIGHT_RATIO = 0.42;
/** Verse bodies below the title may extend toward the frame bottom. */
export const CRUSADE_VERSE_BOTTOM_MARGIN_PX = 48;
export const CRUSADE_SIDE_MARGIN_PX = 120;
export const CRUSADE_TITLE_TOP_PX = 370;
export const CRUSADE_TITLE_FONT_PX = 50;
export const CRUSADE_TITLE_HEIGHT_PX = 88;
export const CRUSADE_BLOCK_GAP_PX = 14;

export const CRUSADE_DEFAULT_BODY_FONT_EN = 46;
export const CRUSADE_DEFAULT_BODY_FONT_HI = 50;
export const CRUSADE_LINE_HEIGHT_EN = 1.14;
export const CRUSADE_LINE_HEIGHT_HI = 1.22;

export type CrusadeResolumeSizes = {
  bodyFontPxEn: number;
  bodyFontPxHi: number;
  enBodyHeight: number;
  hiBodyHeight: number;
};

let measureEl: HTMLDivElement | null = null;

function measureBox(): HTMLDivElement {
  if (!measureEl) {
    measureEl = document.createElement("div");
    measureEl.setAttribute("aria-hidden", "true");
    Object.assign(measureEl.style, {
      position: "fixed",
      left: "-12000px",
      top: "0",
      visibility: "hidden",
      pointerEvents: "none",
      margin: "0",
      display: "block",
      boxSizing: "border-box",
      overflow: "hidden",
      fontWeight: "500",
      fontSynthesis: "none",
      whiteSpace: "normal",
      wordBreak: "normal",
      overflowWrap: "normal",
      hyphens: "none",
      textAlign: "center",
    });
    document.body.appendChild(measureEl);
  }
  return measureEl;
}

function applyCrusadeBodyMeasure(
  el: HTMLDivElement,
  text: string,
  contentWidth: number,
  fontSizePx: number,
  lineHeight: number,
  fontFamily: string,
  script: "hi" | "en",
  englishCase: CrusadeEnglishCase,
  boxHeightPx: number | "auto",
): void {
  const pad = verseBodyEdgePadding(fontSizePx, script);
  el.lang = script === "hi" ? "hi" : "en";
  el.textContent = text;
  el.style.width = `${Math.max(1, Math.round(contentWidth))}px`;
  el.style.fontFamily = fontFamily;
  el.style.fontSize = `${fontSizePx}px`;
  el.style.lineHeight = String(lineHeight);
  el.style.paddingTop = `${pad.paddingTop}px`;
  el.style.paddingBottom = `${pad.paddingBottom}px`;
  el.style.paddingLeft = `${pad.paddingLeft}px`;
  el.style.paddingRight = `${pad.paddingRight}px`;
  el.style.textTransform =
    script === "en" ? crusadeEnglishBodyTransform(englishCase) : "none";
  if (boxHeightPx === "auto") {
    el.style.height = "auto";
    el.style.minHeight = "0";
  } else {
    el.style.height = `${Math.max(1, Math.round(boxHeightPx))}px`;
    el.style.minHeight = "0";
  }
}

function crusadeDisplayText(
  text: string,
  script: "hi" | "en",
  englishCase: CrusadeEnglishCase,
): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  return script === "en"
    ? formatCrusadeEnglishVerse(trimmed, englishCase)
    : trimmed;
}

/** Box height so nothing clips inside `overflow: hidden` (matches card DOM). */
function crusadeBodyBoxHeight(
  text: string,
  contentWidth: number,
  fontSizePx: number,
  lineHeight: number,
  fontFamily: string,
  script: "hi" | "en",
  englishCase: CrusadeEnglishCase,
): number {
  const display = crusadeDisplayText(text, script, englishCase);
  if (!display) return 0;

  const el = measureBox();
  applyCrusadeBodyMeasure(
    el,
    display,
    contentWidth,
    fontSizePx,
    lineHeight,
    fontFamily,
    script,
    englishCase,
    "auto",
  );
  let height = el.scrollHeight;
  const maxHeight = Math.round(fontSizePx * (script === "hi" ? 48 : 36));

  applyCrusadeBodyMeasure(
    el,
    display,
    contentWidth,
    fontSizePx,
    lineHeight,
    fontFamily,
    script,
    englishCase,
    height,
  );
  while (
    el.scrollHeight > el.clientHeight + 1 &&
    height < maxHeight
  ) {
    height += 2;
    applyCrusadeBodyMeasure(
      el,
      display,
      contentWidth,
      fontSizePx,
      lineHeight,
      fontFamily,
      script,
      englishCase,
      height,
    );
  }

  // Highlight spans and matra ink can exceed plain-text measure slightly.
  height += script === "hi" ? Math.ceil(fontSizePx * 0.06) : Math.ceil(fontSizePx * 0.04);
  return height;
}

export function crusadeContentWidth(layout: LayoutSpec): number {
  return Math.max(200, layout.width - CRUSADE_SIDE_MARGIN_PX * 2);
}

export function crusadeColumnX(layout: LayoutSpec): number {
  const w = crusadeContentWidth(layout);
  return Math.round((layout.width - w) / 2);
}

export function crusadeMaxContentBottom(layout: LayoutSpec): number {
  return Math.round(layout.height * CRUSADE_CONTENT_MAX_HEIGHT_RATIO);
}

/** Bottom inset for crusade verse/declaration stacks (matches verse body band). */
export function crusadeFrameContentBottom(layout: LayoutSpec): number {
  return layout.height - CRUSADE_VERSE_BOTTOM_MARGIN_PX;
}

function crusadeVerseStackBottom(layout: LayoutSpec): number {
  return Math.max(crusadeStackTop() + 80, crusadeFrameContentBottom(layout));
}

export function crusadeBodyStackTop(): number {
  return CRUSADE_TITLE_TOP_PX + CRUSADE_TITLE_HEIGHT_PX + CRUSADE_BLOCK_GAP_PX;
}

function crusadeStackTop(): number {
  return crusadeBodyStackTop();
}

function crusadeMaxStackHeight(layout: LayoutSpec): number {
  return Math.max(80, crusadeVerseStackBottom(layout) - crusadeStackTop());
}

const MIN_CRUSADE_BODY_FONT_PX = 6;

function clampCrusadeBodyPx(px: number): number {
  if (!Number.isFinite(px)) return MIN_CRUSADE_BODY_FONT_PX;
  return Math.max(
    MIN_CRUSADE_BODY_FONT_PX,
    Math.min(MAX_VERSE_BODY_FONT_PX, Math.round(px)),
  );
}

function crusadeStackMetrics(
  page: Pick<VersePage, "textEn" | "textHi">,
  layout: LayoutSpec,
  typography: TypographySpec,
  englishCase: CrusadeEnglishCase,
  languages: CrusadeLanguages,
  bodyFontPxEn: number,
  bodyFontPxHi: number,
): { enH: number; hiH: number; total: number } {
  const showEn = crusadeShowsEnglish(languages);
  const showHi = crusadeShowsHindi(languages);
  const contentW = crusadeContentWidth(layout);
  const enH =
    !showEn || bodyFontPxEn <= 0
      ? 0
      : crusadeBodyBoxHeight(
        page.textEn,
        contentW,
        bodyFontPxEn,
        typography.lineHeightEn,
        typography.fontFamilyEn,
        "en",
        englishCase,
      );
  const hiH =
    !showHi || bodyFontPxHi <= 0
      ? 0
      : crusadeBodyBoxHeight(
        page.textHi,
        contentW,
        bodyFontPxHi,
        typography.lineHeightHi,
        typography.fontFamilyHi,
        "hi",
        englishCase,
      );
  const gap = enH > 0 && hiH > 0 ? CRUSADE_BLOCK_GAP_PX : 0;
  return { enH, hiH, total: enH + gap + hiH };
}

/** Respect merged typography (EN/HI independent); shrink only if the stack overflows. */
function fitCrusadeStackToTypographyTargets(
  page: Pick<VersePage, "textEn" | "textHi">,
  layout: LayoutSpec,
  typography: TypographySpec,
  englishCase: CrusadeEnglishCase,
  languages: CrusadeLanguages = "en-first",
): CrusadeResolumeSizes {
  const showEn = crusadeShowsEnglish(languages);
  const showHi = crusadeShowsHindi(languages);
  let bodyFontPxEn = showEn ? clampCrusadeBodyPx(typography.bodyFontPxEn) : 0;
  let bodyFontPxHi = showHi ? clampCrusadeBodyPx(typography.bodyFontPxHi) : 0;

  const maxStackHeight = crusadeMaxStackHeight(layout);
  let metrics = crusadeStackMetrics(
    page,
    layout,
    typography,
    englishCase,
    languages,
    bodyFontPxEn,
    bodyFontPxHi,
  );

  if (metrics.total > maxStackHeight && metrics.total > 0) {
    let lo = MIN_CRUSADE_BODY_FONT_PX / Math.max(bodyFontPxEn, bodyFontPxHi, 1);
    let hi = 1;
    let shrink = lo;
    while (hi - lo > 0.012) {
      const mid = (lo + hi) / 2;
      const fe = showEn
        ? clampCrusadeBodyPx(bodyFontPxEn * mid)
        : 0;
      const fh = showHi
        ? clampCrusadeBodyPx(bodyFontPxHi * mid)
        : 0;
      const trial = crusadeStackMetrics(
        page,
        layout,
        typography,
        englishCase,
        languages,
        fe,
        fh,
      );
      if (trial.total <= maxStackHeight) {
        shrink = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }
    bodyFontPxEn = showEn
      ? clampCrusadeBodyPx(bodyFontPxEn * shrink)
      : 0;
    bodyFontPxHi = showHi
      ? clampCrusadeBodyPx(bodyFontPxHi * shrink)
      : 0;
    metrics = crusadeStackMetrics(
      page,
      layout,
      typography,
      englishCase,
      languages,
      bodyFontPxEn,
      bodyFontPxHi,
    );
  }

  return {
    bodyFontPxEn,
    bodyFontPxHi,
    enBodyHeight: metrics.enH,
    hiBodyHeight: metrics.hiH,
  };
}

/** Largest uniform scale that fits, capped by typography (queue auto-fit). */
function fitCrusadeStack(
  page: Pick<VersePage, "textEn" | "textHi">,
  layout: LayoutSpec,
  typography: TypographySpec,
  englishCase: CrusadeEnglishCase,
  maxScale: number,
  languages: CrusadeLanguages = "en-first",
): CrusadeResolumeSizes {
  const showEn = crusadeShowsEnglish(languages);
  const showHi = crusadeShowsHindi(languages);
  const contentW = crusadeContentWidth(layout);
  const maxStackHeight = crusadeMaxStackHeight(layout);
  const lineHeightEn = typography.lineHeightEn;
  const lineHeightHi = typography.lineHeightHi;
  const baseEn = CRUSADE_DEFAULT_BODY_FONT_EN;
  const baseHi = CRUSADE_DEFAULT_BODY_FONT_HI;

  const minScale =
    MIN_CRUSADE_BODY_FONT_PX / Math.max(baseEn, baseHi);
  let lo = minScale;
  let hi = Math.max(minScale, maxScale);
  let bestScale = lo;
  let bestEnH = 0;
  let bestHiH = 0;

  while (hi - lo > 0.015) {
    const mid = (lo + hi) / 2;
    const fontEn = Math.max(8, Math.round(baseEn * mid));
    const fontHi = Math.max(8, Math.round(baseHi * mid));
    const enH = !showEn
      ? 0
      : crusadeBodyBoxHeight(
        page.textEn,
        contentW,
        fontEn,
        lineHeightEn,
        typography.fontFamilyEn,
        "en",
        englishCase,
      );
    const hiH = !showHi
      ? 0
      : crusadeBodyBoxHeight(
        page.textHi,
        contentW,
        fontHi,
        lineHeightHi,
        typography.fontFamilyHi,
        "hi",
        englishCase,
      );
    const gap = enH > 0 && hiH > 0 ? CRUSADE_BLOCK_GAP_PX : 0;
    const total = enH + gap + hiH;
    if (total <= maxStackHeight) {
      bestScale = mid;
      bestEnH = enH;
      bestHiH = hiH;
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const bodyFontPxEn = Math.max(8, Math.round(baseEn * bestScale));
  const bodyFontPxHi = Math.max(8, Math.round(baseHi * bestScale));

  if (showEn && bestEnH === 0 && page.textEn.trim()) {
    bestEnH = crusadeBodyBoxHeight(
      page.textEn,
      contentW,
      bodyFontPxEn,
      lineHeightEn,
      typography.fontFamilyEn,
      "en",
      englishCase,
    );
  }
  if (showHi && bestHiH === 0 && page.textHi.trim()) {
    bestHiH = crusadeBodyBoxHeight(
      page.textHi,
      contentW,
      bodyFontPxHi,
      lineHeightHi,
      typography.fontFamilyHi,
      "hi",
      englishCase,
    );
  }

  return {
    bodyFontPxEn,
    bodyFontPxHi,
    enBodyHeight: bestEnH,
    hiBodyHeight: bestHiH,
  };
}

export function computeCrusadeResolumeSizes(
  page: Pick<VersePage, "textEn" | "textHi">,
  layout: LayoutSpec,
  typography: TypographySpec,
  englishCase: CrusadeEnglishCase,
  languages: CrusadeLanguages = "en-first",
): CrusadeResolumeSizes {
  return fitCrusadeStack(page, layout, typography, englishCase, 1.08, languages);
}

/** Place verses using merged typography (per-card overrides respected). */
function crusadeTypographyMaxScale(typography: TypographySpec): number {
  const scaleEn = typography.bodyFontPxEn / CRUSADE_DEFAULT_BODY_FONT_EN;
  const scaleHi = typography.bodyFontPxHi / CRUSADE_DEFAULT_BODY_FONT_HI;
  const ceiling = Math.max(
    MAX_VERSE_BODY_FONT_PX / CRUSADE_DEFAULT_BODY_FONT_EN,
    MAX_VERSE_BODY_FONT_PX / CRUSADE_DEFAULT_BODY_FONT_HI,
  );
  return Math.min(Math.max(scaleEn, scaleHi, MIN_CRUSADE_BODY_FONT_PX / CRUSADE_DEFAULT_BODY_FONT_EN), ceiling);
}

/** Auto-fit new/refit cards: grow up to typography caps while text still fits. */
export function crusadeSizesMaxFit(
  page: Pick<VersePage, "textEn" | "textHi">,
  layout: LayoutSpec,
  typography: TypographySpec,
  englishCase: CrusadeEnglishCase,
  languages: CrusadeLanguages = "en-first",
): CrusadeResolumeSizes {
  return fitCrusadeStack(
    page,
    layout,
    typography,
    englishCase,
    crusadeTypographyMaxScale(typography),
    languages,
  );
}

export function crusadeSizesFromTypography(
  page: Pick<VersePage, "textEn" | "textHi">,
  layout: LayoutSpec,
  typography: TypographySpec,
  englishCase: CrusadeEnglishCase,
  languages: CrusadeLanguages = "en-first",
): CrusadeResolumeSizes {
  return fitCrusadeStackToTypographyTargets(
    page,
    layout,
    typography,
    englishCase,
    languages,
  );
}

export type CrusadeResolumeRects = {
  title: Rect;
  bodyEn: Rect;
  bodyHi: Rect;
};

export function crusadeResolumeRects(
  layout: LayoutSpec,
  sizes: CrusadeResolumeSizes,
  languages: CrusadeLanguages = "en-first",
): CrusadeResolumeRects {
  const contentW = crusadeContentWidth(layout);
  const contentX = Math.round((layout.width - contentW) / 2);
  const title: Rect = {
    x: contentX,
    y: CRUSADE_TITLE_TOP_PX,
    width: contentW,
    height: CRUSADE_TITLE_HEIGHT_PX,
  };
  const hindiAbove = crusadeHindiAbove(languages);
  const stack = hindiAbove
    ? [
      { script: "hi" as const, height: sizes.hiBodyHeight },
      { script: "en" as const, height: sizes.enBodyHeight },
    ]
    : [
      { script: "en" as const, height: sizes.enBodyHeight },
      { script: "hi" as const, height: sizes.hiBodyHeight },
    ];
  let y = crusadeStackTop();
  const placed = {
    en: { x: contentX, y, width: contentW, height: 0 },
    hi: { x: contentX, y, width: contentW, height: 0 },
  };
  for (const block of stack) {
    const height = Math.max(0, block.height);
    placed[block.script] = { x: contentX, y, width: contentW, height };
    if (height > 0) y += height + CRUSADE_BLOCK_GAP_PX;
  }
  return { title, bodyEn: placed.en, bodyHi: placed.hi };
}

export function crusadeBodyPaddingStyle(
  fontSizePx: number,
  script: "hi" | "en",
): ReturnType<typeof verseBodyEdgePadding> {
  return verseBodyEdgePadding(fontSizePx, script);
}