import type { CSSProperties } from "react";
import type { TypographySpec } from "../bible/types";

/** Wrap at spaces; shrink font via auto-fit before breaking inside words. */
export function verseBodyPreferWholeWordsStyle(
  textAlign: TypographySpec["textAlign"],
): Pick<CSSProperties, "wordBreak" | "overflowWrap" | "hyphens" | "textAlign"> {
  return {
    wordBreak: "normal",
    overflowWrap: "normal",
    hyphens: "none",
    textAlign,
  };
}

export function verseBodyWrapMeasureStyle(avoidWordBreak: boolean): {
  wordBreak: string;
  overflowWrap: string;
  hyphens: string;
} {
  if (avoidWordBreak) {
    return {
      wordBreak: "normal",
      overflowWrap: "normal",
      hyphens: "none",
    };
  }
  return {
    wordBreak: "break-word",
    overflowWrap: "break-word",
    hyphens: "",
  };
}