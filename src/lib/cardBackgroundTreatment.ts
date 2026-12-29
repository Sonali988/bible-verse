import type { CSSProperties } from "react";

/** How the fade color is blended over the (optionally blurred) photo. */
export type BackgroundFadeMode = "solid" | "bottom" | "top" | "vignette";

export type BackgroundTreatment = {
  /** Gaussian blur on the photo (px). 0 = sharp. */
  blurPx: number;
  /** Fade / tint color (hex). */
  fadeColor: string;
  /** 0 = off, 1 = full strength. */
  fadeOpacity: number;
  fadeMode: BackgroundFadeMode;
};

export const DEFAULT_BACKGROUND_FADE_COLOR = "#000000";

export const DEFAULT_BACKGROUND_TREATMENT: BackgroundTreatment = {
  blurPx: 0,
  fadeColor: DEFAULT_BACKGROUND_FADE_COLOR,
  fadeOpacity: 0,
  fadeMode: "solid",
};

export const BACKGROUND_FADE_MODE_OPTIONS: {
  value: BackgroundFadeMode;
  label: string;
}[] = [
  { value: "solid", label: "Even wash" },
  { value: "bottom", label: "Darker at bottom" },
  { value: "top", label: "Darker at top" },
  { value: "vignette", label: "Darker at edges" },
];

export function isBackgroundFadeMode(raw: unknown): raw is BackgroundFadeMode {
  return (
    raw === "solid" ||
    raw === "bottom" ||
    raw === "top" ||
    raw === "vignette"
  );
}

export function normalizeFadeColor(
  raw: unknown,
  fallback = DEFAULT_BACKGROUND_FADE_COLOR,
): string {
  if (typeof raw !== "string") return fallback;
  const s = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s;
  return fallback;
}

function clampBlur(px: number): number {
  if (!Number.isFinite(px)) return 0;
  return Math.max(0, Math.min(32, Math.round(px)));
}

function clampOpacity(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, Math.round(n * 100) / 100));
}

export function normalizeBackgroundTreatment(
  raw: unknown,
): BackgroundTreatment {
  const d = DEFAULT_BACKGROUND_TREATMENT;
  if (!raw || typeof raw !== "object") return d;
  const t = raw as Partial<BackgroundTreatment>;
  return {
    blurPx: clampBlur(t.blurPx ?? d.blurPx),
    fadeColor: normalizeFadeColor(t.fadeColor),
    fadeOpacity: clampOpacity(t.fadeOpacity ?? d.fadeOpacity),
    fadeMode: isBackgroundFadeMode(t.fadeMode) ? t.fadeMode : d.fadeMode,
  };
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const n = normalizeFadeColor(hex);
  return {
    r: parseInt(n.slice(1, 3), 16),
    g: parseInt(n.slice(3, 5), 16),
    b: parseInt(n.slice(5, 7), 16),
  };
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Overlay gradient / wash above the background image. */
export function backgroundFadeOverlayStyle(
  treatment: BackgroundTreatment,
): CSSProperties | null {
  const a = clampOpacity(treatment.fadeOpacity);
  if (a <= 0) return null;
  const c = normalizeFadeColor(treatment.fadeColor);
  let background: string;
  switch (treatment.fadeMode) {
    case "bottom":
      background = `linear-gradient(to bottom, ${rgba(c, 0)} 0%, ${rgba(c, a * 0.35)} 45%, ${rgba(c, a)} 100%)`;
      break;
    case "top":
      background = `linear-gradient(to top, ${rgba(c, 0)} 0%, ${rgba(c, a * 0.35)} 45%, ${rgba(c, a)} 100%)`;
      break;
    case "vignette":
      background = `radial-gradient(ellipse at center, ${rgba(c, 0)} 0%, ${rgba(c, a * 0.55)} 55%, ${rgba(c, a)} 100%)`;
      break;
    default:
      background = rgba(c, a);
  }
  return {
    position: "absolute",
    inset: 0,
    pointerEvents: "none",
    background,
  };
}

export function backgroundImageBlurStyle(blurPx: number): Pick<
  CSSProperties,
  "filter" | "transform"
> {
  const blur = clampBlur(blurPx);
  if (blur <= 0) return {};
  const scale = 1 + Math.min(0.12, blur / 200);
  return {
    filter: `blur(${blur}px)`,
    transform: `scale(${scale})`,
  };
}