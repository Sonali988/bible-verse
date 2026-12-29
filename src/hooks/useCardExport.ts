import { useCallback, useEffect, useRef, useState } from "react";
import type { VersePage } from "../bible/types";
import { capturePngBlob, prepareExportBatch } from "../export/batchExport";
import { isWebKit } from "../export/browser";
import { triggerDownload, zipBlobs, type DownloadFile } from "../export/downloadZip";
import { ExportRasterHost } from "../export/ExportRasterHost";
import {
  createExportProgressTracker,
  type ExportFormat,
} from "../export/exportProgress";
import { exportProgressStore } from "../export/exportProgressStore";
import type { ExportVariant } from "../export/exportVariant";
import { datedZipFileName, uniqueExportPngFileNames } from "../lib/exportFileNames";
import { formatReference } from "../lib/referenceParser";
import type { CrusadeEnglishCase } from "../lib/crusadeEnglishCase";
import type { CrusadeLanguages } from "../lib/crusadeLanguages";
import type { VerseBlockOrder } from "../lib/verseBlockOrder";
import type { LayoutSpec, TypographySpec } from "../bible/types";
import type { BackgroundTreatment } from "../lib/cardBackgroundTreatment";

export type ManualDownload = { filename: string; url: string };

type ExportHostProps = {
  cardLayout: LayoutSpec;
  resolumeLayout: LayoutSpec;
  typography: TypographySpec;
  resolumeTypography: TypographySpec;
  backgroundDataUrl: string | null;
  backgroundTreatment: BackgroundTreatment;
  englishLabel: string;
  hindiLabel: string;
  verseBlockOrder: VerseBlockOrder;
  crusadeEnglishCase: CrusadeEnglishCase;
  crusadeLanguages: CrusadeLanguages;
};

export function useCardExport(hostProps: ExportHostProps) {
  const [exportBusy, setExportBusy] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [manualDownloads, setManualDownloads] = useState<ManualDownload[]>([]);
  const exportHostRef = useRef<ExportRasterHost | null>(null);

  const clearManualDownloads = useCallback(() => {
    setManualDownloads((prev) => {
      if (prev.length === 0) return prev;
      const urls = prev.map((item) => item.url);
      window.setTimeout(() => {
        for (const url of urls) URL.revokeObjectURL(url);
      }, 60_000);
      return [];
    });
  }, []);

  useEffect(() => {
    if (exportModalOpen) return;
    clearManualDownloads();
  }, [exportModalOpen, clearManualDownloads]);

  useEffect(() => clearManualDownloads, [clearManualDownloads]);

  useEffect(() => {
    const host = new ExportRasterHost();
    host.mount(document.body);
    exportHostRef.current = host;
    return () => {
      host.destroy();
      exportHostRef.current = null;
    };
  }, []);

  useEffect(() => {
    exportHostRef.current?.setProps({
      cardLayout: hostProps.cardLayout,
      resolumeLayout: hostProps.resolumeLayout,
      typography: hostProps.typography,
      resolumeTypography: hostProps.resolumeTypography,
      backgroundDataUrl: hostProps.backgroundDataUrl,
      backgroundTreatment: hostProps.backgroundTreatment,
      englishLabel: hostProps.englishLabel,
      labelHi: hostProps.hindiLabel,
      verseBlockOrder: hostProps.verseBlockOrder,
      crusadeEnglishCase: hostProps.crusadeEnglishCase,
      crusadeLanguages: hostProps.crusadeLanguages,
    });
  }, [hostProps]);

  const clearExportProgressSoon = useCallback(() => {
    window.setTimeout(() => exportProgressStore.setImmediate(null), 5000);
  }, []);

  const runExportBatch = useCallback(
    async (
      variant: ExportVariant,
      list: VersePage[],
      format: ExportFormat,
      onBlob: (page: VersePage, blob: Blob, index: number) => void | Promise<void>,
    ) => {
      const host = exportHostRef.current;
      if (!host) throw new Error("Export host missing");
      const tracker = createExportProgressTracker(list.length, format, variant);
      setExportBusy(true);
      exportProgressStore.setImmediate(tracker.preparing());
      let completed = 0;
      host.setCapturing(true);
      try {
        const layoutSize = await prepareExportBatch(host, variant, list[0]!);
        for (let i = 0; i < list.length; i++) {
          const p = list[i]!;
          exportProgressStore.set(tracker.rendering(i, formatReference(p.ref)));
          const t0 = performance.now();
          const blob = await capturePngBlob(host, p, variant, layoutSize);
          tracker.recordRender(performance.now() - t0);
          await onBlob(p, blob, i);
          completed = i + 1;
        }
        return tracker;
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        exportProgressStore.setImmediate(tracker.error(message, completed));
        setExportBusy(false);
        clearExportProgressSoon();
        throw e;
      } finally {
        host.setCapturing(false);
      }
    },
    [clearExportProgressSoon],
  );

  const deliverFiles = useCallback((files: DownloadFile[]) => {
    if (isWebKit()) {
      setManualDownloads((prev) => {
        for (const item of prev) URL.revokeObjectURL(item.url);
        return files.map((file) => ({
          filename: file.name,
          url: URL.createObjectURL(file.blob),
        }));
      });
      return;
    }
    for (const file of files) triggerDownload(file.blob, file.name);
  }, []);

  const downloadPng = useCallback(
    async (variant: ExportVariant, pages: VersePage[], pageIds: string[]) => {
      const list = pages.filter((p) => pageIds.includes(p.id));
      if (list.length === 0) return;
      clearManualDownloads();
      const files: DownloadFile[] = [];
      try {
        const names = uniqueExportPngFileNames(
          list,
          variant,
          hostProps.englishLabel,
          hostProps.hindiLabel,
          hostProps.verseBlockOrder,
          true,
          false,
          hostProps.crusadeLanguages,
        );
        const tracker = await runExportBatch(variant, list, "png", (_p, blob, i) => {
          files.push({ name: names[i]!, blob });
        });
        deliverFiles(files);
        exportProgressStore.setImmediate(tracker.complete());
      } finally {
        setExportBusy(false);
        clearExportProgressSoon();
      }
    },
    [
      clearExportProgressSoon,
      clearManualDownloads,
      deliverFiles,
      runExportBatch,
      hostProps.englishLabel,
      hostProps.hindiLabel,
      hostProps.verseBlockOrder,
      hostProps.crusadeLanguages,
    ],
  );

  const downloadZip = useCallback(
    async (variant: ExportVariant, pages: VersePage[], pageIds: string[]) => {
      const list = pages.filter((p) => pageIds.includes(p.id));
      if (list.length === 0) return;
      clearManualDownloads();
      const entries: DownloadFile[] = [];
      try {
        const names = uniqueExportPngFileNames(
          list,
          variant,
          hostProps.englishLabel,
          hostProps.hindiLabel,
          hostProps.verseBlockOrder,
          false,
          true,
          hostProps.crusadeLanguages,
        );
        const tracker = await runExportBatch(variant, list, "zip", (p, blob, i) => {
          entries.push({
            name: names[i]!,
            blob,
          });
        });
        exportProgressStore.setImmediate(tracker.zipping());
        const zip = await zipBlobs(entries);
        deliverFiles([{ name: datedZipFileName(variant), blob: zip }]);
        exportProgressStore.setImmediate(tracker.complete());
      } finally {
        setExportBusy(false);
        clearExportProgressSoon();
      }
    },
    [
      clearExportProgressSoon,
      clearManualDownloads,
      deliverFiles,
      runExportBatch,
      hostProps.englishLabel,
      hostProps.hindiLabel,
      hostProps.verseBlockOrder,
      hostProps.crusadeLanguages,
    ],
  );

  return {
    exportBusy,
    exportModalOpen,
    setExportModalOpen,
    manualDownloads,
    downloadPng,
    downloadZip,
  };
}
