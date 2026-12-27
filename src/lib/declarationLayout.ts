import type { CSSProperties } from "react";
import {
  MAX_VERSE_BODY_FONT_PX,
  type LayoutSpec,
  type PageTypographyOverrides,
  type Rect,
  type TypographySpec,
} from "../bible/types";
import {
  crusadeEnglishBodyTransform,
  type CrusadeEnglishCase,
} from "./crusadeEnglishCase";
import {
  activeCardLanguages,
  crusadeHindiAbove,
  crusadeShowsEnglish,
  crusadeShowsHindi,
  type CrusadeLanguages,
} from "./crusadeLanguages";
import {
  CRUSADE_LINE_HEIGHT_EN,
  CRUSADE_LINE_HEIGHT_HI,
  CRUSADE_TITLE_HEIGHT_PX,
  CRUSADE_TITLE_TOP_PX,
  crusadeBodyStackTop,
  crusadeColumnX,
  crusadeContentWidth,
  crusadeFrameContentBottom,
} from "./crusadeResolumeLayout";
import {
  MAX_SENTENCES_PER_CARD,
  splitTrailingReference,
  type DeclarationPerCard,
  type DeclarationSentence,
  pageDeclarationLanguage,
  pageDeclarationNumber,
  type PageDeclaration,
} from "./declarations";
import type { VerseBlockOrder } from "./verseBlockOrder";
import { verseBodyEdgePadding } from "./verseBoxStyle";

export type DeclarationMode = "service" | "crusade";
export type DeclarationVariant = "live" | "resolume";

/** Service mode: declaration text targets about 65px on the Resolume card. */
export const DECLARATION_SERVICE_FONT_PX = 65;
/** Auto grouping adds sentences while the fitted size stays at or above this. */
export const DECLARATION_SERVICE_MIN_FONT_PX = 60;
export const DECLARATION_CRUSADE_FONT_PX = 60;
export const DECLARATION_CRUSADE_MIN_FONT_PX = 44;

export function declarationMode(order: VerseBlockOrder): DeclarationMode {
  return order === "crusade" ? "crusade" : "service";
}

export function declarationHeadingLabel(
  declaration: PageDeclaration,
  ref: { verse: number },
): string {
  const n = pageDeclarationNumber(declaration, ref);
  return `Declaration ${Number.isFinite(n) ? Math.max(1, Math.round(n)) : 1}`;
}

/** Language stack for one declaration card (split EN/HI vs bilingual). */
export function declarationCardLanguages(
  declaration: PageDeclaration,
  order: VerseBlockOrder,
  crusadeLanguages: CrusadeLanguages,
): CrusadeLanguages {
  const lang = pageDeclarationLanguage(declaration);
  if (lang === "en") return "en-only";
  if (lang === "hi") return "hi-only";
  return activeCardLanguages(order, crusadeLanguages);
}

function crusadeResolumeDeclarationColumn(layout: LayoutSpec): Pick<Rect, "x" | "width"> {
  const width = crusadeContentWidth(layout);
  return { x: crusadeColumnX(layout), width };
}

/** Title band: crusade Resolume uses {@link CRUSADE_TITLE_TOP_PX}; service uses layout.titleHi. */
export function declarationTitleBox(
  layout: LayoutSpec,
  variant: DeclarationVariant,
  mode: DeclarationMode,
): Rect {
  if (variant === "resolume" && mode === "crusade") {
    const column = crusadeResolumeDeclarationColumn(layout);
    return {
      x: column.x,
      y: CRUSADE_TITLE_TOP_PX,
      width: column.width,
      height: CRUSADE_TITLE_HEIGHT_PX,
    };
  }
  return { ...layout.titleHi };
}

/** Sentence stack below the title (crusade LED band or layout body boxes). */
export function declarationContentBox(
  layout: LayoutSpec,
  variant: DeclarationVariant,
  mode: DeclarationMode,
): Rect {
  if (variant === "resolume" && mode === "crusade") {
    const column = crusadeResolumeDeclarationColumn(layout);
    const top = crusadeBodyStackTop();
    const bottom = crusadeFrameContentBottom(layout);
    return {
      x: column.x,
      y: top,
      width: column.width,
      height: Math.max(80, bottom - top),
    };
  }
  if (variant === "resolume") {
    const top = layout.bodyHi.y;
    const bottom = crusadeFrameContentBottom(layout);
    return {
      x: layout.bodyHi.x,
      y: top,
      width: layout.bodyHi.width,
      height: Math.max(80, bottom - top),
    };
  }
  const top = layout.bodyHi.y;
  const bottom = layout.bodyEn.y + layout.bodyEn.height;
  return {
    x: layout.bodyHi.x,
    y: top,
    width: layout.bodyHi.width,
    height: Math.max(80, bottom - top),
  };
}

/** @alias declarationContentBox */
export function declarationBox(
  layout: LayoutSpec,
  variant: DeclarationVariant,
  mode: DeclarationMode,
): Rect {
  return declarationContentBox(layout, variant, mode);
}

/** Blocks start at the top of the text area. */
export function declarationVerticalAlign(): CSSProperties["justifyContent"] {
  return "flex-start";
}

export function declarationMaxFontPx(
  variant: DeclarationVariant,
  mode: DeclarationMode,
): number {
  return variant === "resolume" && mode === "crusade"
    ? DECLARATION_CRUSADE_FONT_PX
    : DECLARATION_SERVICE_FONT_PX;
}

function declarationMinFontPx(mode: DeclarationMode): number {
  return mode === "crusade"
    ? DECLARATION_CRUSADE_MIN_FONT_PX
    : DECLARATION_SERVICE_MIN_FONT_PX;
}

export function declarationLineHeights(
  variant: DeclarationVariant,
  mode: DeclarationMode,
  typography: TypographySpec,
): { hi: number; en: number } {
  if (variant === "resolume" && mode === "crusade") {
    return { hi: CRUSADE_LINE_HEIGHT_HI, en: CRUSADE_LINE_HEIGHT_EN };
  }
  return { hi: typography.lineHeightHi, en: typography.lineHeightEn };
}

export function declarationAlign(
  variant: DeclarationVariant,
  mode: DeclarationMode,
): "left" | "center" {
  if (variant === "resolume" && mode === "crusade") return "center";
  return "left";
}

export function declarationGaps(fontPx: number): { line: number; group: number } {
  return {
    line: Math.max(8, Math.round(fontPx * 0.3)),
    group: Math.max(16, Math.round(fontPx * 0.5)),
  };
}

/** One sentence group (Hindi + English)—plain stack like verse bodies. */
export function declarationBlockStyle(fontPx: number): CSSProperties {
  const gaps = declarationGaps(fontPx);
  return {
    display: "flex",
    flexDirection: "column",
    boxSizing: "border-box",
    width: "100%",
    gap: `${gaps.line}px`,
  };
}

/** Scripts in display order for the chosen language option. */
export function declarationScripts(languages: CrusadeLanguages): ("hi" | "en")[] {
  const out: ("hi" | "en")[] = [];
  const hiFirst = crusadeHindiAbove(languages);
  const order: ("hi" | "en")[] = hiFirst ? ["hi", "en"] : ["en", "hi"];
  for (const script of order) {
    if (script === "hi" && crusadeShowsHindi(languages)) out.push("hi");
    if (script === "en" && crusadeShowsEnglish(languages)) out.push("en");
  }
  return out;
}

export type DeclarationLineStyleInput = {
  script: "hi" | "en";
  fontPx: number;
  family: string;
  lineHeight: number;
  align: "left" | "center" | "right";
  englishCase: CrusadeEnglishCase;
  color: string;
};

/** Shared by the card DOM and the measuring DOM so both agree on line breaks. */
export function declarationLineStyle(i: DeclarationLineStyleInput): CSSProperties {
  return {
    boxSizing: "border-box",
    width: "100%",
    margin: "0",
    padding: "0",
    fontFamily: i.family,
    fontSize: `${i.fontPx}px`,
    lineHeight: String(i.lineHeight),
    textAlign: i.align,
    textTransform:
      i.script === "en" ? crusadeEnglishBodyTransform(i.englishCase) : "none",
    fontWeight: "500",
    color: i.color,
    wordBreak: "normal",
    overflowWrap: "normal",
    hyphens: "none",
  };
}

type StackInput = {
  sentences: DeclarationSentence[];
  closing?: boolean;
  languages: CrusadeLanguages;
  englishCase: CrusadeEnglishCase;
  typography: TypographySpec;
  variant: DeclarationVariant;
  mode: DeclarationMode;
};

let measureRoot: HTMLDivElement | null = null;

function measureContainer(): HTMLDivElement {
  if (!measureRoot) {
    measureRoot = document.createElement("div");
    measureRoot.setAttribute("aria-hidden", "true");
    Object.assign(measureRoot.style, {
      position: "fixed",
      left: "-12000px",
      top: "0",
      visibility: "hidden",
      pointerEvents: "none",
      margin: "0",
      display: "flex",
      flexDirection: "column",
      boxSizing: "border-box",
      fontSynthesis: "none",
    });
    document.body.appendChild(measureRoot);
  }
  return measureRoot;
}

function fillLine(el: HTMLElement, text: string, italicReference: boolean): void {
  const { main, ref } = splitTrailingReference(text);
  if (italicReference && ref) {
    el.append(`${main} `);
    const em = document.createElement("em");
    em.style.fontStyle = "italic";
    em.style.fontSynthesis = "style";
    em.textContent = ref;
    el.appendChild(em);
    return;
  }
  el.textContent = text.trim();
}

function measureStackHeight(
  input: StackInput,
  width: number,
  fontPx: number,
): number {
  const root = measureContainer();
  root.replaceChildren();
  root.style.width = `${Math.max(1, Math.round(width))}px`;
  const gaps = declarationGaps(fontPx);
  root.style.gap = `${gaps.group}px`;
  const lineHeights = declarationLineHeights(
    input.variant,
    input.mode,
    input.typography,
  );
  const align = declarationAlign(input.variant, input.mode);
  const scripts = declarationScripts(input.languages);

  for (const sentence of input.sentences) {
    const group = document.createElement("div");
    Object.assign(group.style, declarationBlockStyle(fontPx));
    for (const script of scripts) {
      const text = sentence[script].trim();
      if (!text) continue;
      const line = document.createElement("div");
      line.lang = script;
      const pad = verseBodyEdgePadding(fontPx, script);
      Object.assign(
        line.style,
        declarationLineStyle({
          script,
          fontPx,
          family:
            script === "hi"
              ? input.typography.fontFamilyHi
              : input.typography.fontFamilyEn,
          lineHeight: script === "hi" ? lineHeights.hi : lineHeights.en,
          align,
          englishCase: input.englishCase,
          color: input.typography.bodyColor,
        }),
        pad,
      );
      fillLine(line, text, !input.closing);
      group.appendChild(line);
    }
    if (group.childElementCount > 0) root.appendChild(group);
  }

  const height = root.getBoundingClientRect().height;
  root.replaceChildren();
  return Math.ceil(height);
}

/** Largest font size (px, up to `maxPx`) at which the stack fits `box`. */
export function fitDeclarationFont(
  input: StackInput & { box: Rect; maxPx: number; minPx?: number },
): number {
  // Small safety margin: line boxes can differ from the measurement by a few px.
  const available = input.box.height - 6;
  const fits = (px: number) =>
    measureStackHeight(input, input.box.width, px) <= available;
  let lo = Math.max(6, input.minPx ?? 8);
  let hi = Math.max(lo, Math.min(MAX_VERSE_BODY_FONT_PX, input.maxPx));
  if (fits(hi)) return hi;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (fits(mid)) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

function effectiveCase(
  variant: DeclarationVariant,
  englishCase: CrusadeEnglishCase,
): CrusadeEnglishCase {
  // The Live card keeps the English text as written.
  return variant === "live" ? "sentence" : englishCase;
}

/** Per-card font sizes for a declaration card on the given variant. */
export function declarationFontOverrides(
  declaration: PageDeclaration,
  layout: LayoutSpec,
  typography: TypographySpec,
  variant: DeclarationVariant,
  order: VerseBlockOrder,
  englishCase: CrusadeEnglishCase,
  crusadeLanguages: CrusadeLanguages,
): Pick<PageTypographyOverrides, "bodyFontPxHi" | "bodyFontPxEn"> {
  const mode = declarationMode(order);
  const px = fitDeclarationFont({
    sentences: declaration.sentences,
    closing: declaration.closing,
    languages: declarationCardLanguages(declaration, order, crusadeLanguages),
    englishCase: effectiveCase(variant, englishCase),
    typography,
    variant,
    mode,
    box: declarationBox(layout, variant, mode),
    maxPx: declarationMaxFontPx(variant, mode),
  });
  const lang = pageDeclarationLanguage(declaration);
  if (lang === "en") return { bodyFontPxEn: px };
  if (lang === "hi") return { bodyFontPxHi: px };
  return { bodyFontPxHi: px, bodyFontPxEn: px };
}

/** Group sentences into cards (fixed count, or as many as fit at the minimum size). */
export function packDeclarationSentences(input: {
  sentences: DeclarationSentence[];
  perCard: DeclarationPerCard;
  layout: LayoutSpec;
  typography: TypographySpec;
  order: VerseBlockOrder;
  englishCase: CrusadeEnglishCase;
  crusadeLanguages: CrusadeLanguages;
}): DeclarationSentence[][] {
  const { sentences, perCard } = input;
  if (sentences.length === 0) return [];

  if (perCard !== "auto") {
    const groups: DeclarationSentence[][] = [];
    for (let i = 0; i < sentences.length; i += perCard) {
      groups.push(sentences.slice(i, i + perCard));
    }
    return groups;
  }

  const mode = declarationMode(input.order);
  const base = {
    languages: activeCardLanguages(input.order, input.crusadeLanguages),
    englishCase: effectiveCase("resolume", input.englishCase),
    typography: input.typography,
    variant: "resolume" as const,
    mode,
    box: declarationBox(input.layout, "resolume", mode),
    maxPx: declarationMaxFontPx("resolume", mode),
  };
  const floor = declarationMinFontPx(mode);

  const groups: DeclarationSentence[][] = [];
  let current: DeclarationSentence[] = [];
  for (const sentence of sentences) {
    if (current.length === 0) {
      current = [sentence];
      continue;
    }
    const trial = [...current, sentence];
    const fitsTogether =
      trial.length <= MAX_SENTENCES_PER_CARD &&
      fitDeclarationFont({ ...base, sentences: trial }) >= floor;
    if (fitsTogether) {
      current = trial;
    } else {
      groups.push(current);
      current = [sentence];
    }
  }
  if (current.length > 0) groups.push(current);
  return groups;
}
