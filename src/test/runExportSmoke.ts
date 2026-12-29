import { ExportRasterHost } from "../export/ExportRasterHost";
import { capturePngBlob, prepareExportBatch } from "../export/batchExport";
import type { PngLayoutSize } from "../export/renderPng";
import {
  EXPORT_SMOKE_CASES,
  EXPORT_SMOKE_HOST_PROPS,
  type ExportSmokeCase,
} from "./exportSmokeFixtures";

export type ExportSmokeCaseResult = {
  id: string;
  ok: boolean;
  error?: string;
  width?: number;
  height?: number;
  byteLength?: number;
};

export type ExportSmokeResult = {
  ok: boolean;
  cases: ExportSmokeCaseResult[];
};

const MIN_PNG_BYTES = 6_000;

async function loadBackgroundDataUrl(): Promise<string | null> {
  try {
    const res = await fetch("/bg.png");
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function readPngDimensions(blob: Blob): Promise<PngLayoutSize | null> {
  try {
    const buffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (bytes.length < 24) return null;
    const sig = [137, 80, 78, 71, 13, 10, 26, 10];
    for (let i = 0; i < sig.length; i++) {
      if (bytes[i] !== sig[i]) return null;
    }
    const width =
      (bytes[16]! << 24) |
      (bytes[17]! << 16) |
      (bytes[18]! << 8) |
      bytes[19]!;
    const height =
      (bytes[20]! << 24) |
      (bytes[21]! << 16) |
      (bytes[22]! << 8) |
      bytes[23]!;
    return { width, height };
  } catch {
    return null;
  }
}

async function runCase(
  host: ExportRasterHost,
  smokeCase: ExportSmokeCase,
  backgroundDataUrl: string | null,
): Promise<ExportSmokeCaseResult> {
  const { id, variant, page } = smokeCase;
  try {
    host.setProps({
      ...EXPORT_SMOKE_HOST_PROPS,
      backgroundDataUrl,
      verseBlockOrder: smokeCase.verseBlockOrder,
      crusadeLanguages: smokeCase.crusadeLanguages,
    });
    host.setCapturing(true);
    const layoutSize = await prepareExportBatch(host, variant, page);
    const blob = await capturePngBlob(host, page, variant, layoutSize);

    if (blob.size < MIN_PNG_BYTES) {
      return {
        id,
        ok: false,
        error: `PNG too small (${blob.size} bytes)`,
        byteLength: blob.size,
      };
    }

    const dims = await readPngDimensions(blob);
    const expected =
      variant === "live"
        ? EXPORT_SMOKE_HOST_PROPS.cardLayout
        : EXPORT_SMOKE_HOST_PROPS.resolumeLayout;
    if (
      dims &&
      (dims.width !== expected.width || dims.height !== expected.height)
    ) {
      return {
        id,
        ok: false,
        error: `Unexpected dimensions ${dims.width}×${dims.height} (expected ${expected.width}×${expected.height})`,
        width: dims.width,
        height: dims.height,
        byteLength: blob.size,
      };
    }

    return {
      id,
      ok: true,
      width: dims?.width,
      height: dims?.height,
      byteLength: blob.size,
    };
  } catch (e) {
    return {
      id,
      ok: false,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

/** Rasterizes representative cards and fails if any export is blank or invalid. */
export async function runExportSmoke(): Promise<ExportSmokeResult> {
  const host = new ExportRasterHost();
  const container = document.createElement("div");
  container.setAttribute("data-export-smoke-host", "true");
  document.body.appendChild(container);

  const backgroundDataUrl = await loadBackgroundDataUrl();
  const cases: ExportSmokeCaseResult[] = [];

  try {
    host.mount(container);
    for (const smokeCase of EXPORT_SMOKE_CASES) {
      cases.push(await runCase(host, smokeCase, backgroundDataUrl));
    }
  } finally {
    host.setCapturing(false);
    host.destroy();
    container.remove();
  }

  return {
    ok: cases.every((c) => c.ok),
    cases,
  };
}