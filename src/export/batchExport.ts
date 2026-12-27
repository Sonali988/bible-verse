import type { VersePage } from "../bible/types";
import { formatReference } from "../lib/referenceParser";
import type { ExportRasterHost } from "./ExportRasterHost";
import type { ExportVariant } from "./exportVariant";
import { isWebKit } from "./browser";
import { buildFontEmbedCss, ensureCardFontsReady, getBaseCardFontEmbedCss } from "./exportFonts";
import { compactPngBlob } from "./compressPng";
import {
  forceLayout,
  renderNodeToPng,
  waitForImagesIn,
  waitForPaint,
  type PngLayoutSize,
  type RenderPngOptions,
} from "./renderPng";

const MAX_CAPTURE_ATTEMPTS = 3;

function pageHasVerseText(page: VersePage): boolean {
  return page.textEn.trim().length > 0 || page.textHi.trim().length > 0;
}

function renderHasVerseText(node: HTMLElement): boolean {
  return (node.textContent?.trim().length ?? 0) > 0;
}

/** Detects the all-white PNG html-to-image produces when capture sees no painted content. */
async function isMostlyBlankWhitePng(blob: Blob): Promise<boolean> {
  try {
    const bitmap = await createImageBitmap(blob);
    const sampleW = Math.min(96, bitmap.width);
    const sampleH = Math.min(54, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = sampleW;
    canvas.height = sampleH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return false;
    }
    ctx.drawImage(bitmap, 0, 0, sampleW, sampleH);
    bitmap.close();
    const { data } = ctx.getImageData(0, 0, sampleW, sampleH);

    let whiteish = 0;
    const pixels = data.length / 4;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i]! > 248 && data[i + 1]! > 248 && data[i + 2]! > 248) {
        whiteish++;
      }
    }
    return pixels > 0 && whiteish / pixels > 0.98;
  } catch {
    return false;
  }
}

async function exportLooksBlank(
  blob: Blob,
  node: HTMLElement,
  page: VersePage,
): Promise<boolean> {
  if (!pageHasVerseText(page)) return false;
  if (!renderHasVerseText(node)) return true;
  return isMostlyBlankWhitePng(blob);
}

/** Warm fonts and resolve layout size before a batch export. */
export async function prepareExportBatch(
  host: ExportRasterHost,
  variant: ExportVariant,
  firstPage: VersePage,
): Promise<PngLayoutSize> {
  host.renderPage(firstPage, variant);
  await waitForPaint();
  const typography = host.getTypographyForPage(firstPage, variant);
  await ensureCardFontsReady(typography);
  await document.fonts.ready;
  await getBaseCardFontEmbedCss();
  return host.getLayoutSize(variant);
}

/** True when the raster has almost no contrast inside the first text box (missing glyphs). */
async function rasterMissingPaintedText(
  blob: Blob,
  node: HTMLElement,
): Promise<boolean> {
  const target = node.querySelector(
    ".verse-body-box, .declaration-line, .crusade-title-box span, .resolume-title-box span",
  );
  if (!target) return true;
  const nodeRect = node.getBoundingClientRect();
  const box = target.getBoundingClientRect();
  if (
    nodeRect.width < 1 ||
    nodeRect.height < 1 ||
    box.width < 12 ||
    box.height < 12
  ) {
    return false;
  }
  try {
    const bitmap = await createImageBitmap(blob);
    try {
      const sx = Math.max(
        0,
        Math.min(
          bitmap.width - 1,
          Math.floor(
            ((box.left - nodeRect.left) / nodeRect.width) * bitmap.width,
          ),
        ),
      );
      const sy = Math.max(
        0,
        Math.min(
          bitmap.height - 1,
          Math.floor(
            ((box.top - nodeRect.top) / nodeRect.height) * bitmap.height,
          ),
        ),
      );
      const sw = Math.max(
        8,
        Math.min(bitmap.width - sx, Math.ceil((box.width / nodeRect.width) * bitmap.width)),
      );
      const sh = Math.max(
        8,
        Math.min(
          bitmap.height - sy,
          Math.ceil((box.height / nodeRect.height) * bitmap.height),
        ),
      );
      const canvas = document.createElement("canvas");
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext("2d");
      if (!ctx) return false;
      ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, sw, sh);
      const { data } = ctx.getImageData(0, 0, sw, sh);
      let bright = 0;
      let varied = 0;
      const pixels = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i]!;
        const g = data[i + 1]!;
        const b = data[i + 2]!;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        if (max > 230) bright++;
        if (max - min > 28) varied++;
      }
      // White verse / declaration text paints bright, high-chroma edge pixels.
      return pixels > 0 && bright / pixels < 0.02 && varied / pixels < 0.04;
    } finally {
      bitmap.close();
    }
  } catch {
    return false;
  }
}

async function rasterizeNode(
  node: HTMLElement,
  size: PngLayoutSize,
): Promise<Blob> {
  forceLayout(node);
  await waitForImagesIn(node);
  const fontEmbedCSS = await buildFontEmbedCss(node);
  const attempts: RenderPngOptions[] = [{ fontEmbedCSS }];
  if (!isWebKit()) {
    attempts.push({ fontEmbedCSS: "" });
  }
  let blob: Blob | null = null;
  for (const options of attempts) {
    const next = await renderNodeToPng(
      node,
      size,
      options.fontEmbedCSS === "" ? undefined : options,
    );
    blob = next;
    const missing = await rasterMissingPaintedText(next, node);
    if (!missing) return next;
  }
  if (!blob) throw new Error("PNG export failed");
  return blob;
}

export async function capturePngBlob(
  host: ExportRasterHost,
  page: VersePage,
  variant: ExportVariant,
  layoutSize: PngLayoutSize,
): Promise<Blob> {
  await ensureCardFontsReady(host.getTypographyForPage(page, variant));
  await document.fonts.ready;

  const rasterSize = (): PngLayoutSize => {
    const size = host.getLayoutSize(variant);
    return size.width > 0 && size.height > 0 ? size : layoutSize;
  };

  let blob: Blob | null = null;
  let node = host.getSnapshotNode(variant);

  for (let attempt = 0; attempt < MAX_CAPTURE_ATTEMPTS; attempt++) {
    host.renderPage(page, variant);
    await waitForPaint();
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, 50 * attempt));
    }

    node = host.getSnapshotNode(variant);
    blob = await rasterizeNode(node, rasterSize());

    if (!(await exportLooksBlank(blob, node, page))) {
      return compactPngBlob(blob);
    }
  }

  throw new Error(
    `Export produced a blank image for ${formatReference(page.ref)}. Please try again.`,
  );
}
