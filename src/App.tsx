import { useCallback, useEffect, useMemo, useState } from "react";
import type { CrusadeEnglishCase } from "./lib/crusadeEnglishCase";
import type { CrusadeLanguages } from "./lib/crusadeLanguages";
import {
  createDeclarationTopic,
  type DeclarationTopic,
} from "./lib/declarations";
import { refitPagesBodyFonts } from "./lib/fitVerseBodyFont";
import type { VerseBlockOrder } from "./lib/verseBlockOrder";
import type { AppBootstrapData } from "./AppBootstrap";
import { AppHeader } from "./components/AppHeader";
import { CardPreviewSection } from "./components/CardPreviewSection";
import { DataPanelSidebar } from "./components/DataPanelSidebar";
import { EditCardRail } from "./components/EditCardRail";
import { ExportModal } from "./components/ExportModal";
import { PageQueuePanel } from "./components/PageQueuePanel";
import { ReferencePicker } from "./components/ReferencePicker";
import { SqliteUploadModal } from "./components/SqliteUploadModal";
import { VerseDraftPanel } from "./components/VerseDraftPanel";
import type { ExportVariant } from "./export/exportVariant";
import { useAppPersistence, readBackgroundFile } from "./hooks/useAppPersistence";
import { useBibleSources } from "./hooks/useBibleSources";
import { useCardDesign } from "./hooks/useCardDesign";
import { useCardExport } from "./hooks/useCardExport";
import { usePageQueue } from "./hooks/usePageQueue";
import { hindiSourceUsesSqlite } from "./config/hindiSources";
import {
  loadLiveOutputPageId,
  subscribeLivePresent,
} from "./lib/livePresent";
import {
  normalizeBackgroundTreatment,
  type BackgroundTreatment,
} from "./lib/cardBackgroundTreatment";
import {
  defaultBackgroundSlots,
  selectedBackgroundUrl,
  type BackgroundSlots,
  type PersistedState,
} from "./lib/storage";

const SIDEBAR_ID = "app-sidebar-panel";
const BIBLE_SOURCES_ID = "bible-sources";
const EDIT_RAIL_ID = "app-edit-rail-panel";

export default function App({
  bootstrap,
  sharedStorage = false,
  onReloadShared,
}: {
  bootstrap: AppBootstrapData;
  sharedStorage?: boolean;
  onReloadShared?: () => Promise<void>;
}) {
  const persisted = bootstrap.persisted;
  const [backgrounds, setBackgrounds] = useState<BackgroundSlots>(
    () => persisted.backgrounds ?? defaultBackgroundSlots(),
  );
  const [backgroundTreatment, setBackgroundTreatment] =
    useState<BackgroundTreatment>(() =>
      normalizeBackgroundTreatment(persisted.backgroundTreatment),
    );
  const [liveOutputPageId, setLiveOutputPageId] = useState<string | null>(
    () => persisted.liveOutputPageId ?? loadLiveOutputPageId(),
  );
  const [declarationTopics, setDeclarationTopics] = useState<DeclarationTopic[]>(
    () => persisted.declarationTopics ?? [],
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bibleSourcesRequest, setBibleSourcesRequest] = useState(0);
  const [editRailOpen, setEditRailOpen] = useState(false);
  const [workflowVariant, setWorkflowVariant] = useState<ExportVariant>("live");

  const bible = useBibleSources(persisted);
  const design = useCardDesign(persisted);

  useEffect(() => {
    return subscribeLivePresent((msg) => {
      if (msg.type === "present") setLiveOutputPageId(msg.pageId);
    });
  }, []);

  const queue = usePageQueue(
    persisted.pages,
    persisted.savedSections,
    bible.providerEn,
    bible.providerHi,
    {
      cardLayout: design.cardLayout,
      typography: design.typography,
      resolumeLayout: design.resolumeLayout,
      resolumeTypography: design.resolumeTypography,
      verseBlockOrder: design.verseBlockOrder,
      crusadeEnglishCase: design.crusadeEnglishCase,
      crusadeLanguages: design.crusadeLanguages,
    },
  );

  const refitQueueFonts = useCallback(
    (
      order: VerseBlockOrder,
      englishCase: CrusadeEnglishCase,
      languages: CrusadeLanguages,
    ) => {
      void document.fonts.ready.then(() => {
        queue.setPages((pages) =>
          refitPagesBodyFonts(
            pages,
            design.cardLayout,
            design.typography,
            design.resolumeLayout,
            design.resolumeTypography,
            order,
            englishCase,
            languages,
          ),
        );
      });
    },
    [
      design.cardLayout,
      design.resolumeLayout,
      design.resolumeTypography,
      design.typography,
      queue.setPages,
    ],
  );

  const onCrusadeEnglishCaseChange = useCallback(
    (englishCase: CrusadeEnglishCase) => {
      design.setCrusadeEnglishCase(englishCase);
      refitQueueFonts(design.verseBlockOrder, englishCase, design.crusadeLanguages);
    },
    [
      design.crusadeLanguages,
      design.setCrusadeEnglishCase,
      design.verseBlockOrder,
      refitQueueFonts,
    ],
  );

  const onCrusadeLanguagesChange = useCallback(
    (languages: CrusadeLanguages) => {
      design.setCrusadeLanguages(languages);
      if (design.verseBlockOrder === "crusade") {
        refitQueueFonts("crusade", design.crusadeEnglishCase, languages);
        return;
      }
      design.setVerseBlockOrder(languages);
      refitQueueFonts(languages, design.crusadeEnglishCase, languages);
    },
    [
      design.crusadeEnglishCase,
      design.setCrusadeLanguages,
      design.setVerseBlockOrder,
      design.verseBlockOrder,
      refitQueueFonts,
    ],
  );

  const onCardModeChange = useCallback(
    (mode: "service" | "crusade") => {
      const language: CrusadeLanguages =
        design.verseBlockOrder === "crusade"
          ? design.crusadeLanguages
          : design.verseBlockOrder;
      design.setCrusadeLanguages(language);
      const order: VerseBlockOrder = mode === "crusade" ? "crusade" : language;
      design.setVerseBlockOrder(order);
      refitQueueFonts(order, design.crusadeEnglishCase, language);
    },
    [
      design.crusadeEnglishCase,
      design.crusadeLanguages,
      design.setCrusadeLanguages,
      design.setVerseBlockOrder,
      design.verseBlockOrder,
      refitQueueFonts,
    ],
  );

  useEffect(() => {
    if (
      liveOutputPageId &&
      !queue.pages.some((p) => p.id === liveOutputPageId)
    ) {
      setLiveOutputPageId(null);
    }
  }, [queue.pages, liveOutputPageId]);

  const cardBackgroundUrl = selectedBackgroundUrl(backgrounds);

  const persistedSnapshot = useMemo(
    (): PersistedState => ({
      pages: queue.pages,
      savedSections: queue.savedSections,
      declarationTopics,
      cardLayout: design.cardLayout,
      typography: design.typography,
      resolumeLayout: design.resolumeLayout,
      resolumeTypography: design.resolumeTypography,
      verseBlockOrder: design.verseBlockOrder,
      crusadeEnglishCase: design.crusadeEnglishCase,
      crusadeLanguages: design.crusadeLanguages,
      hindiSourceId: bible.hindiSourceId,
      englishSqliteVersionId: bible.englishVersionId,
      backgrounds,
      backgroundTreatment,
      liveOutputPageId,
    }),
    [queue.pages, queue.savedSections, declarationTopics, design.cardLayout, design.typography, design.resolumeLayout, design.resolumeTypography, design.verseBlockOrder, design.crusadeEnglishCase, design.crusadeLanguages, bible.hindiSourceId, bible.englishVersionId, backgrounds, backgroundTreatment, liveOutputPageId],
  );

  const { sharedSaveState, bgSaveWarning, setBgSaveWarning } = useAppPersistence(
    persistedSnapshot,
    sharedStorage,
    bootstrap.remoteUpdatedAt,
  );

  const exportHostProps = useMemo(
    () => ({
      cardLayout: design.cardLayout,
      resolumeLayout: design.resolumeLayout,
      typography: design.typography,
      resolumeTypography: design.resolumeTypography,
      backgroundDataUrl: cardBackgroundUrl,
      backgroundTreatment,
      englishLabel: bible.englishLabel,
      hindiLabel: bible.hindiLabel,
      verseBlockOrder: design.verseBlockOrder,
      crusadeEnglishCase: design.crusadeEnglishCase,
      crusadeLanguages: design.crusadeLanguages,
    }),
    [design.cardLayout, design.resolumeLayout, design.typography, design.resolumeTypography, design.verseBlockOrder, design.crusadeEnglishCase, design.crusadeLanguages, cardBackgroundUrl, backgroundTreatment, bible.englishLabel, bible.hindiLabel],
  );

  const cardExport = useCardExport(exportHostProps);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sidebarOpen]);

  const onBgFile = (slotIndex: number, file: File | null) => {
    readBackgroundFile(
      file,
      (url) => {
        setBackgrounds((prev) => {
          const images = [...prev.images];
          images[slotIndex] = url;
          return {
            images,
            selectedIndex: url ? slotIndex : prev.selectedIndex,
          };
        });
      },
      setBgSaveWarning,
    );
  };

  const onSelectBackground = (slotIndex: number) => {
    setBackgrounds((prev) =>
      prev.images[slotIndex] ? { ...prev, selectedIndex: slotIndex } : prev,
    );
  };

  const openBibleSources = () => {
    setSidebarOpen(true);
    setBibleSourcesRequest((n) => n + 1);
  };

  useEffect(() => {
    if (!sidebarOpen || bibleSourcesRequest === 0) return;
    const frame = window.requestAnimationFrame(() => {
      const target = document.getElementById(BIBLE_SOURCES_ID);
      const scroller = target?.closest(".app-sidebar__scroll");
      if (!target || !(scroller instanceof HTMLElement)) return;
      const top =
        target.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top +
        scroller.scrollTop;
      scroller.scrollTo({ top, behavior: "auto" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [sidebarOpen, bibleSourcesRequest]);

  const onClearBackgroundSlot = (slotIndex: number) => {
    setBackgrounds((prev) => {
      const images = [...prev.images];
      images[slotIndex] = null;
      let selectedIndex = prev.selectedIndex;
      if (selectedIndex === slotIndex) {
        const next = images.findIndex((img) => img);
        selectedIndex = next >= 0 ? next : 0;
      }
      return { images, selectedIndex };
    });
    setBgSaveWarning(null);
  };

  return (
    <>
      <AppHeader
        sidebarOpen={sidebarOpen}
        sidebarId={SIDEBAR_ID}
        pagesCount={queue.pages.length}
        selected={queue.selected}
        sharedStorage={sharedStorage}
        sharedSaveState={sharedSaveState}
        onReloadShared={onReloadShared}
        editRailOpen={editRailOpen}
        editRailId={EDIT_RAIL_ID}
        onToggleSidebar={() => setSidebarOpen((open) => !open)}
        onToggleEditRail={() => setEditRailOpen((open) => !open)}
      />

      <div className={sidebarOpen ? "app-layout app-layout--sidebar-open" : "app-layout"}>
        <DataPanelSidebar
          open={sidebarOpen}
          sidebarId={SIDEBAR_ID}
          bgSaveWarning={bgSaveWarning}
          sharedStorage={sharedStorage}
          backgrounds={backgrounds}
          backgroundTreatment={backgroundTreatment}
          onBackgroundTreatmentChange={setBackgroundTreatment}
          bundledStatus={bible.bundledStatus}
          englishLabel={bible.englishLabel}
          hindiLabel={bible.hindiLabel}
          englishUsesYouVersion={bible.englishUsesYouVersion}
          sqliteEnActive={bible.sqliteEnActive}
          sqliteHiActive={bible.sqliteHiActive}
          enBundledLoading={bible.enBundledLoading}
          hiBundledLoading={bible.hiBundledLoading}
          englishVersionId={bible.englishVersionId}
          hindiSourceId={bible.hindiSourceId}
          sqliteFileErr={bible.sqliteFileErr}
          sqliteLoadNote={bible.sqliteLoadNote}
          onClose={() => setSidebarOpen(false)}
          onBgFile={onBgFile}
          onSelectBackground={onSelectBackground}
          onClearBackgroundSlot={onClearBackgroundSlot}
          onEnglishVersionChange={bible.setEnglishVersionId}
          onHindiSourceChange={bible.setHindiSourceId}
          onOpenSqliteUpload={bible.setSqliteUploadLang}
          savedSections={queue.savedSections}
          exportBusy={cardExport.exportBusy}
          onCreateSavedSection={(name) => {
            queue.createSection(name);
          }}
          onRenameSavedSection={queue.renameSection}
          onDeleteSavedSection={queue.deleteSection}
          onCopySavedToQueue={queue.copyPageFromSectionToQueue}
          onMoveSavedToQueue={queue.movePageFromSectionToQueue}
          onCopyAllSavedToQueue={queue.copyAllFromSectionToQueue}
          onRemoveFromSavedSection={queue.removePageFromSection}
          declarationTopics={declarationTopics}
          onCreateDeclarationTopic={(draft) =>
            setDeclarationTopics((prev) => [...prev, createDeclarationTopic(draft)])
          }
          onUpdateDeclarationTopic={(topicId, draft) =>
            setDeclarationTopics((prev) =>
              prev.map((t) =>
                t.id === topicId
                  ? {
                      ...t,
                      ...draft,
                      name: draft.name.trim().slice(0, 120) || "Declarations",
                    }
                  : t,
              ),
            )
          }
          onDeleteDeclarationTopic={(topicId) =>
            setDeclarationTopics((prev) => prev.filter((t) => t.id !== topicId))
          }
          onAddDeclarationToQueue={queue.addDeclarationCards}
        />

        <div className={editRailOpen ? "app-content app-content--edit-open" : "app-content"}>
          <div className="app-content__main">
            <div className="workflow-block">
              <p className="workflow-heading">1 · Build your queue</p>

              <ReferencePicker
                providerEn={bible.providerEn}
                providerHi={bible.providerHi}
                onPreview={queue.onPreview}
                onOpenBibleSources={openBibleSources}
              />

              {queue.draft && queue.draft.length > 0 && (
                <VerseDraftPanel
                  draft={queue.draft}
                  hindiLabel={bible.hindiLabel}
                  englishLabel={bible.englishLabel}
                  onAdd={() => void queue.addPage()}
                />
              )}

              <PageQueuePanel
                pages={queue.pages}
                selectedId={queue.selectedId}
                selected={queue.selected}
                onSelect={(id) => queue.selectPage(id, "both")}
                onRemove={queue.removePage}
                onRemoveAll={queue.removeAllPages}
                exportBusy={cardExport.exportBusy}
                onOpenExport={() => cardExport.setExportModalOpen(true)}
                onUpdateHighlights={queue.updateSelectedHighlights}
                onUpdateText={queue.updateSelectedText}
                onUpdateTitles={queue.updateSelectedTitles}
                labelEn={bible.englishLabel}
                labelHi={bible.hindiLabel}
                savedSections={queue.savedSections}
                onCreateSection={queue.createSection}
                onMovePageToSection={queue.movePageToSection}
                onMoveAllPagesToSection={queue.moveAllPagesToSection}
              />
            </div>

            <div className="workflow-block">
              <p className="workflow-heading">2 · Preview</p>
              <CardPreviewSection
                pages={queue.pages}
                selectedId={queue.selectedId}
                selected={queue.selected}
                editRailOpen={editRailOpen}
                cardLayout={design.cardLayout}
                resolumeLayout={design.resolumeLayout}
                typography={design.typography}
                resolumeTypography={design.resolumeTypography}
                cardBackgroundUrl={cardBackgroundUrl}
                backgroundTreatment={backgroundTreatment}
                englishLabel={bible.englishLabel}
                hindiLabel={bible.hindiLabel}
                verseBlockOrder={design.verseBlockOrder}
                crusadeEnglishCase={design.crusadeEnglishCase}
                crusadeLanguages={design.crusadeLanguages}
                previewScale={design.previewScale}
                previewScaledSize={design.previewScaledSize}
                previewScaleResolume={design.previewScaleResolume}
                previewScaledSizeResolume={design.previewScaledSizeResolume}
                selectedLiveTypography={design.selectedLiveTypography(queue.selected)}
                selectedResolumeTypography={design.selectedResolumeTypography(queue.selected)}
                onSelectPage={queue.selectPage}
                onUpdateLiveTypography={(patch) =>
                  design.updatePageTypographyForSelected(
                    queue.selectedId,
                    patch,
                    "typographySizes",
                    queue.setPages,
                  )
                }
                onUpdateResolumeTypography={(patch) =>
                  design.updatePageTypographyForSelected(
                    queue.selectedId,
                    patch,
                    "resolumeTypographySizes",
                    queue.setPages,
                  )
                }
              />
            </div>
          </div>

          {editRailOpen && (
            <EditCardRail
              editRailId={EDIT_RAIL_ID}
              workflowVariant={workflowVariant}
              verseBlockOrder={design.verseBlockOrder}
              crusadeEnglishCase={design.crusadeEnglishCase}
              crusadeLanguages={design.crusadeLanguages}
              cardLayout={design.cardLayout}
              resolumeLayout={design.resolumeLayout}
              typography={design.typography}
              resolumeTypography={design.resolumeTypography}
              onVariantChange={setWorkflowVariant}
              onModeChange={onCardModeChange}
              onCrusadeEnglishCaseChange={onCrusadeEnglishCaseChange}
              onCrusadeLanguagesChange={onCrusadeLanguagesChange}
              onUpdateCardLayout={(fn) => {
                design.updateCardLayout(fn);
                refitQueueFonts(
                  design.verseBlockOrder,
                  design.crusadeEnglishCase,
                  design.crusadeLanguages,
                );
              }}
              onUpdateTypography={(fn) => {
                design.updateTypography(fn);
                refitQueueFonts(
                  design.verseBlockOrder,
                  design.crusadeEnglishCase,
                  design.crusadeLanguages,
                );
              }}
              onUpdateResolumeLayout={(fn) => {
                design.updateResolumeLayout(fn);
                refitQueueFonts(
                  design.verseBlockOrder,
                  design.crusadeEnglishCase,
                  design.crusadeLanguages,
                );
              }}
              onUpdateResolumeTypography={(fn) => {
                design.updateResolumeTypography(fn);
                refitQueueFonts(
                  design.verseBlockOrder,
                  design.crusadeEnglishCase,
                  design.crusadeLanguages,
                );
              }}
              onResetCardDesign={() => design.resetCardDesign(queue.setPages)}
              onResetResolumeDesign={() => design.resetResolumeDesign(queue.setPages)}
              onClose={() => setEditRailOpen(false)}
            />
          )}
        </div>
      </div>

      <SqliteUploadModal
        open={bible.sqliteUploadLang === "en"}
        languageLabel="English"
        disabled={bible.englishUsesYouVersion}
        disabledReason="Switch English to a SQLite translation before uploading a file."
        onClose={() => bible.setSqliteUploadLang(null)}
        onFile={(file) => bible.loadSqlite(file, "en")}
      />
      <SqliteUploadModal
        open={bible.sqliteUploadLang === "hi"}
        languageLabel="Hindi"
        disabled={!hindiSourceUsesSqlite(bible.hindiSourceId)}
        disabledReason="Select a SQLite Hindi translation before uploading a file."
        onClose={() => bible.setSqliteUploadLang(null)}
        onFile={(file) => bible.loadSqlite(file, "hi")}
      />

      <ExportModal
        open={cardExport.exportModalOpen}
        pages={queue.pages}
        selectedId={queue.selectedId}
        exportBusy={cardExport.exportBusy}
        manualDownloads={cardExport.manualDownloads}
        onClose={() => cardExport.setExportModalOpen(false)}
        onDownloadPng={(variant, ids) => void cardExport.downloadPng(variant, queue.pages, ids)}
        onDownloadZip={(variant, ids) => void cardExport.downloadZip(variant, queue.pages, ids)}
      />
    </>
  );
}
