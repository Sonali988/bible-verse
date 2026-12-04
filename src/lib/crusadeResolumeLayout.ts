import type { LayoutSpec, Rect, TypographySpec, VersePage } from "../bible/types";
import {
  crusadeEnglishBodyTransform,
  type CrusadeEnglishCase,
  formatCrusadeEnglishVerse,
} from "./crusadeEnglishCase";
import { verseBodyEdgePadding } from "./verseBoxStyle";

/** LED crusade strip — upper portion of frame, centered (reference graphics). */
export const CRUSADE_CONTENT_MAX_HEIGHT_RATIO = 0.42;
export const CRUSADE_SIDE_MARGIN_PX = 120;
export const CRUSADE_TITLE_TOP_PX = 58;
export const CRUSADE_TITLE_HEIGHT_PX = 88;
export const CRUSADE_BLOCK_GAP_PX = 14;

export const CRUSADE_DEFAULT_BODY_FONT_EN = 42;
export const CRUSADE_DEFAULT_BODY_FONT_HI = 46;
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

export function crusadeMaxContentBottom(layout: LayoutSpec): number {
  return Math.round(layout.height * CRUSADE_CONTENT_MAX_HEIGHT_RATIO);
}

function crusadeStackTop(): number {
  return CRUSADE_TITLE_TOP_PX + CRUSADE_TITLE_HEIGHT_PX + CRUSADE_BLOCK_GAP_PX;
}

function crusadeMaxStackHeight(layout: LayoutSpec): number {
  return Math.max(80, crusadeMaxContentBottom(layout) - crusadeStackTop());
}

function fitCrusadeStack(
  page: Pick<VersePage, "textEn" | "textHi">,
  layout: LayoutSpec,
  typography: TypographySpec,
  englishCase: CrusadeEnglishCase,
  maxScale: number,
): CrusadeResolumeSizes {
  const contentW = crusadeContentWidth(layout);
  const maxStackHeight = crusadeMaxStackHeight(layout);
  const baseEn = CRUSADE_DEFAULT_BODY_FONT_EN;
  const baseHi = CRUSADE_DEFAULT_BODY_FONT_HI;

  let lo = 0.28;
  let hi = Math.max(0.35, maxScale);
  let bestScale = lo;
  let bestEnH = 0;
  let bestHiH = 0;

  while (hi - lo > 0.015) {
    const mid = (lo + hi) / 2;
    const fontEn = Math.max(8, Math.round(baseEn * mid));
    const fontHi = Math.max(8, Math.round(baseHi * mid));
    const enH = crusadeBodyBoxHeight(
      page.textEn,
      contentW,
      fontEn,
      CRUSADE_LINE_HEIGHT_EN,
      typography.fontFamilyEn,
      "en",
      englishCase,
    );
    const hiH = crusadeBodyBoxHeight(
      page.textHi,
      contentW,
      fontHi,
      CRUSADE_LINE_HEIGHT_HI,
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

  if (bestEnH === 0 && page.textEn.trim()) {
    bestEnH = crusadeBodyBoxHeight(
      page.textEn,
      contentW,
      bodyFontPxEn,
      CRUSADE_LINE_HEIGHT_EN,
      typography.fontFamilyEn,
      "en",
      englishCase,
    );
  }
  if (bestHiH === 0 && page.textHi.trim()) {
    bestHiH = crusadeBodyBoxHeight(
      page.textHi,
      contentW,
      bodyFontPxHi,
      CRUSADE_LINE_HEIGHT_HI,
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
): CrusadeResolumeSizes {
  return fitCrusadeStack(page, layout, typography, englishCase, 1.08);
}

/** Place verses using merged typography (per-card overrides respected). */
export function crusadeSizesFromTypography(
  page: Pick<VersePage, "textEn" | "textHi">,
  layout: LayoutSpec,
  typography: TypographySpec,
  englishCase: CrusadeEnglishCase,
): CrusadeResolumeSizes {
  const maxScale = Math.max(
    typography.bodyFontPxEn / CRUSADE_DEFAULT_BODY_FONT_EN,
    typography.bodyFontPxHi / CRUSADE_DEFAULT_BODY_FONT_HI,
    0.35,
  );
  return fitCrusadeStack(
    page,
    layout,
    typography,
    englishCase,
    Math.min(maxScale, 1.35),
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
): CrusadeResolumeRects {
  const contentW = crusadeContentWidth(layout);
  const contentX = Math.round((layout.width - contentW) / 2);
  const title: Rect = {
    x: contentX,
    y: CRUSADE_TITLE_TOP_PX,
    width: contentW,
    height: CRUSADE_TITLE_HEIGHT_PX,
  };
  let y = crusadeStackTop();
  const bodyEn: Rect = {
    x: contentX,
    y,
    width: contentW,
    height: Math.max(0, sizes.enBodyHeight),
  };
  if (sizes.enBodyHeight > 0) {
    y += sizes.enBodyHeight + CRUSADE_BLOCK_GAP_PX;
  }
  const bodyHi: Rect = {
    x: contentX,
    y,
    width: contentW,
    height: Math.max(0, sizes.hiBodyHeight),
  };
  return { title, bodyEn, bodyHi };
}

export function crusadeBodyPaddingStyle(
  fontSizePx: number,
  script: "hi" | "en",
): ReturnType<typeof verseBodyEdgePadding> {
  return verseBodyEdgePadding(fontSizePx, script);
}