import {
  MAX_VERSE_BODY_FONT_PX,
  mergePageTypography,
  type LayoutSpec,
  type PageTypographyOverrides,
  type TypographySpec,
  type VersePage,
} from "../bible/types";
import { crusadeSizesMaxFit } from "./crusadeResolumeLayout";
import { declarationFontOverrides } from "./declarationLayout";
import {
  crusadeEnglishBodyTransform,
  type CrusadeEnglishCase,
} from "./crusadeEnglishCase";
import type { CrusadeLanguages } from "./crusadeLanguages";
import {
  liveVerseBlockOrder,
  verseBodyRect,
  type VerseBlockOrder,
} from "./verseBlockOrder";
import { verseBodyEdgePadding } from "./verseBoxStyle";
import { verseBodyWrapMeasureStyle } from "./verseBodyWrap";

const MIN_VERSE_BODY_FONT_PX = 6;

export type VerseCardMeasureVariant = "live" | "resolume";

export type FitVerseBodyFontInput = {
  text: string;
  boxWidth: number;
  boxHeight: number;
  fontFamily: string;
  lineHeight: number;
  textAlign: TypographySpec["textAlign"];
  script: "hi" | "en";
  cardVariant?: VerseCardMeasureVariant;
  /** Single-language cards: fit with normal wrapping; break words only if unavoidable. */
  avoidWordBreak?: boolean;
  resolumeEnglishCase?: CrusadeEnglishCase;
};

function verseBodyAlignmentStyle(
  textAlign: TypographySpec["textAlign"],
  script: "hi" | "en",
): { textAlign: TypographySpec["textAlign"]; hyphens?: "auto" | "manual" } {
  if (textAlign === "justify") {
    return {
      textAlign: "justify",
      hyphens: script === "en" ? "auto" : "manual",
    };
  }
  return { textAlign };
}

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
    });
    document.body.appendChild(measureEl);
  }
  return measureEl;
}

function verseBodyFitsBox(
  el: HTMLDivElement,
  fontSizePx: number,
  script: "hi" | "en",
): boolean {
  if (
    el.scrollHeight > el.clientHeight + 1 ||
    el.scrollWidth > el.clientWidth + 1
  ) {
    return false;
  }
  if (script !== "en" || !el.firstChild) return true;

  const range = document.createRange();
  range.selectNodeContents(el);
  const rects = range.getClientRects();
  if (rects.length === 0) return true;
  let lastBottom = 0;
  for (const rect of rects) {
    if (rect.bottom > lastBottom) lastBottom = rect.bottom;
  }
  const box = el.getBoundingClientRect();
  // Line boxes ignore glyph ink; keep room for descenders on the last line.
  const descent = Math.ceil(fontSizePx * 0.22);
  return lastBottom + descent <= box.bottom + 0.5;
}

function applyVerseBodyMeasureStyles(
  el: HTMLDivElement,
  input: FitVerseBodyFontInput,
  fontSizePx: number,
  avoidWordBreak: boolean,
): void {
  const align = verseBodyAlignmentStyle(input.textAlign, input.script);
  const wrap = verseBodyWrapMeasureStyle(avoidWordBreak);
  const pad = verseBodyEdgePadding(fontSizePx, input.script);
  el.lang = input.script === "hi" ? "hi" : "en";
  el.textContent = input.text;
  if (input.script === "en" && input.cardVariant === "resolume") {
    el.style.textTransform = crusadeEnglishBodyTransform(
      input.resolumeEnglishCase ?? "all-caps",
    );
  } else {
    el.style.removeProperty("textTransform");
  }
  el.style.width = `${Math.max(1, Math.round(input.boxWidth))}px`;
  el.style.height = `${Math.max(1, Math.round(input.boxHeight))}px`;
  el.style.fontFamily = input.fontFamily;
  el.style.fontSize = `${fontSizePx}px`;
  el.style.lineHeight = String(input.lineHeight);
  el.style.textAlign = align.textAlign;
  el.style.wordBreak = wrap.wordBreak;
  el.style.overflowWrap = wrap.overflowWrap;
  if (wrap.hyphens) {
    el.style.hyphens = wrap.hyphens;
  } else if (avoidWordBreak) {
    el.style.hyphens = "none";
  } else if (align.hyphens) {
    el.style.hyphens = align.hyphens;
  } else {
    el.style.removeProperty("hyphens");
  }
  if (input.cardVariant === "resolume" && input.textAlign === "justify") {
    el.style.textAlignLast = "left";
  } else {
    el.style.removeProperty("textAlignLast");
  }
  el.style.paddingTop = `${pad.paddingTop}px`;
  el.style.paddingBottom = `${pad.paddingBottom}px`;
  el.style.paddingLeft = `${pad.paddingLeft}px`;
  el.style.paddingRight = `${pad.paddingRight}px`;
}

function fitVerseBodyFontPxWithWrap(
  input: FitVerseBodyFontInput,
  avoidWordBreak: boolean,
): number {
  const text = input.text.trim();
  const maxPx = MAX_VERSE_BODY_FONT_PX;
  if (!text) return maxPx;

  const el = measureBox();
  let lo = MIN_VERSE_BODY_FONT_PX - 1;
  let hi = maxPx + 1;

  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    applyVerseBodyMeasureStyles(el, input, mid, avoidWordBreak);
    if (verseBodyFitsBox(el, mid, input.script)) lo = mid;
    else hi = mid;
  }

  const size = Math.max(MIN_VERSE_BODY_FONT_PX, lo);
  applyVerseBodyMeasureStyles(el, input, size, avoidWordBreak);
  return size;
}


/**
 * Largest body font size (px) so `text` fits in the layout box using the same
 * box model as {@link VerseCard} / {@link ResolumeVerseCard} verse bodies.
 */
export function fitVerseBodyFontPx(input: FitVerseBodyFontInput): number {
  if (input.avoidWordBreak) {
    const wholeWordSize = fitVerseBodyFontPxWithWrap(input, true);
    const el = measureBox();
    applyVerseBodyMeasureStyles(el, input, wholeWordSize, true);
    if (verseBodyFitsBox(el, wholeWordSize, input.script)) {
      return wholeWordSize;
    }
    return fitVerseBodyFontPxWithWrap(input, false);
  }
  return fitVerseBodyFontPxWithWrap(input, false);
}

/** Per-page body font overrides for one layout + typography preset. */
export function computeAutoFitBodyFontOverrides(
  page: Pick<VersePage, "textEn" | "textHi" | "declaration">,
  layout: LayoutSpec,
  typography: TypographySpec,
  verseBlockOrder: VerseBlockOrder,
  cardVariant: VerseCardMeasureVariant = "live",
  crusadeEnglishCase: CrusadeEnglishCase = "all-caps",
  crusadeLanguages: CrusadeLanguages = "en-first",
): Pick<PageTypographyOverrides, "bodyFontPxHi" | "bodyFontPxEn"> {
  if (page.declaration) {
    return declarationFontOverrides(
      page.declaration,
      layout,
      typography,
      cardVariant,
      verseBlockOrder,
      crusadeEnglishCase,
      crusadeLanguages,
    );
  }

  if (verseBlockOrder === "crusade" && cardVariant === "resolume") {
    const sizes = crusadeSizesMaxFit(
      page,
      layout,
      typography,
      crusadeEnglishCase,
      crusadeLanguages,
    );
    return {
      bodyFontPxEn: sizes.bodyFontPxEn,
      bodyFontPxHi: sizes.bodyFontPxHi,
    };
  }

  const fitOrder = liveVerseBlockOrder(verseBlockOrder, crusadeLanguages);
  const resolumeCompact =
    cardVariant === "resolume" && (fitOrder === "hi-only" || fitOrder === "en-only");
  const bodyRectOptions = resolumeCompact
    ? { resolumeSingleLanguageCompact: true as const }
    : undefined;

  if (fitOrder === "hi-only") {
    const hiRect = verseBodyRect(layout, "hi", fitOrder, bodyRectOptions);
    return {
      bodyFontPxHi: fitVerseBodyFontPx({
        text: page.textHi,
        boxWidth: hiRect.width,
        boxHeight: hiRect.height,
        fontFamily: typography.fontFamilyHi,
        lineHeight: typography.lineHeightHi,
        textAlign: typography.textAlign,
        script: "hi",
        cardVariant,
        avoidWordBreak: true,
      }),
    };
  }
  if (fitOrder === "en-only") {
    const enRect = verseBodyRect(layout, "en", fitOrder, bodyRectOptions);
    return {
      bodyFontPxEn: fitVerseBodyFontPx({
        text: page.textEn,
        boxWidth: enRect.width,
        boxHeight: enRect.height,
        fontFamily: typography.fontFamilyEn,
        lineHeight: typography.lineHeightEn,
        textAlign: typography.textAlign,
        script: "en",
        cardVariant,
        avoidWordBreak: true,
        resolumeEnglishCase: crusadeEnglishCase,
      }),
    };
  }

  const hiRect = verseBodyRect(layout, "hi", fitOrder, bodyRectOptions);
  const enRect = verseBodyRect(layout, "en", fitOrder, bodyRectOptions);

  return {
    bodyFontPxHi: fitVerseBodyFontPx({
      text: page.textHi,
      boxWidth: hiRect.width,
      boxHeight: hiRect.height,
      fontFamily: typography.fontFamilyHi,
      lineHeight: typography.lineHeightHi,
      textAlign: typography.textAlign,
      script: "hi",
      cardVariant,
    }),
    bodyFontPxEn: fitVerseBodyFontPx({
      text: page.textEn,
      boxWidth: enRect.width,
      boxHeight: enRect.height,
      fontFamily: typography.fontFamilyEn,
      lineHeight: typography.lineHeightEn,
      textAlign: typography.textAlign,
      script: "en",
      cardVariant,
      resolumeEnglishCase: crusadeEnglishCase,
    }),
  };
}

export function refitPagesBodyFonts(
  pages: VersePage[],
  cardLayout: LayoutSpec,
  typography: TypographySpec,
  resolumeLayout: LayoutSpec,
  resolumeTypography: TypographySpec,
  verseBlockOrder: VerseBlockOrder,
  crusadeEnglishCase: CrusadeEnglishCase = "all-caps",
  crusadeLanguages: CrusadeLanguages = "en-first",
): VersePage[] {
  return pages.map((page) => ({
    ...page,
    typographySizes: computeAutoFitBodyFontOverrides(
      page,
      cardLayout,
      mergePageTypography(typography, page, "typographySizes"),
      verseBlockOrder,
      "live",
      crusadeEnglishCase,
      crusadeLanguages,
    ),
    resolumeTypographySizes: computeAutoFitBodyFontOverrides(
      page,
      resolumeLayout,
      mergePageTypography(resolumeTypography, page, "resolumeTypographySizes"),
      verseBlockOrder,
      "resolume",
      crusadeEnglishCase,
      crusadeLanguages,
    ),
  }));
}
