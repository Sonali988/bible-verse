import type { CSSProperties } from "react";
import type { TypographySpec } from "../bible/types";

/** Legibility presets for title + verse body on light or busy backgrounds. */
export type CardTextShadow = "none" | "cloudy" | "readable" | "lift" | "strong";

export const DEFAULT_TEXT_SHADOW_COLOR = "#ffffff";

export const CARD_TEXT_SHADOW_OPTIONS: {
  value: CardTextShadow;
  label: string;
  hint: string;
}[] = [
  {
    value: "none",
    label: "None",
    hint: "No shadow (best on dark backgrounds).",
  },
  {
    value: "cloudy",
    label: "Cloudy glow (Recommended)",
    hint:
      "Wide soft halo using your shadow color — use dark blue or black behind white text on light plates.",
  },
  {
    value: "readable",
    label: "Tighter halo",
    hint: "Smaller glow; good when cloudy feels too heavy.",
  },
  {
    value: "lift",
    label: "Lifted (logo style)",
    hint: "Hard offset shadow like channel logos.",
  },
  {
    value: "strong",
    label: "Strong edge",
    hint: "Thin outline plus glow for very busy frames.",
  },
];

export function isCardTextShadow(raw: unknown): raw is CardTextShadow {
  return (
    raw === "none" ||
    raw === "cloudy" ||
    raw === "readable" ||
    raw === "lift" ||
    raw === "strong"
  );
}

export function normalizeCardTextShadow(raw: unknown): CardTextShadow {
  return isCardTextShadow(raw) ? raw : "none";
}

export function normalizeTextShadowColor(
  raw: unknown,
  fallback = DEFAULT_TEXT_SHADOW_COLOR,
): string {
  if (typeof raw !== "string") return fallback;
  const s = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s;
  return fallback;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const n = normalizeTextShadowColor(hex);
  return {
    r: parseInt(n.slice(1, 3), 16),
    g: parseInt(n.slice(3, 5), 16),
    b: parseInt(n.slice(5, 7), 16),
  };
}

function shadowRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function cardTextShadowCss(
  preset: CardTextShadow,
  shadowColor: string,
): string | undefined {
  const c = normalizeTextShadowColor(shadowColor);
  switch (preset) {
    case "cloudy":
      return [
        `0 0 6px ${shadowRgba(c, 0.95)}`,
        `0 0 14px ${shadowRgba(c, 0.88)}`,
        `0 0 28px ${shadowRgba(c, 0.72)}`,
        `0 0 44px ${shadowRgba(c, 0.55)}`,
        `0 0 64px ${shadowRgba(c, 0.38)}`,
        `0 0 88px ${shadowRgba(c, 0.22)}`,
        `0 1px 3px ${shadowRgba(c, 0.9)}`,
      ].join(", ");
    case "readable":
      return [
        `0 0 10px ${shadowRgba(c, 0.9)}`,
        `0 0 22px ${shadowRgba(c, 0.65)}`,
        `0 0 4px ${shadowRgba(c, 0.95)}`,
        `0 2px 6px ${shadowRgba(c, 0.8)}`,
      ].join(", ");
    case "lift":
      return [
        `-3px -3px 0 ${shadowRgba(c, 0.5)}`,
        `-6px -6px 0 ${shadowRgba(c, 0.32)}`,
        `0 0 18px ${shadowRgba(c, 0.45)}`,
        `0 0 36px ${shadowRgba(c, 0.25)}`,
      ].join(", ");
    case "strong":
      return [
        `1px 0 0 ${shadowRgba(c, 0.95)}`,
        `-1px 0 0 ${shadowRgba(c, 0.95)}`,
        `0 1px 0 ${shadowRgba(c, 0.95)}`,
        `0 -1px 0 ${shadowRgba(c, 0.95)}`,
        `0 0 16px ${shadowRgba(c, 0.88)}`,
        `0 0 32px ${shadowRgba(c, 0.55)}`,
      ].join(", ");
    default:
      return undefined;
  }
}

export function typographyTextShadowStyle(
  typography: Pick<TypographySpec, "textShadow" | "textShadowColor">,
): Pick<CSSProperties, "textShadow"> {
  const preset = normalizeCardTextShadow(typography.textShadow);
  const css = cardTextShadowCss(
    preset,
    typography.textShadowColor ?? DEFAULT_TEXT_SHADOW_COLOR,
  );
  return css ? { textShadow: css } : {};
}