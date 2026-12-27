import {
  useLayoutEffect,
  useState,
  type CSSProperties,
} from "react";
import {
  DEFAULT_CARD_BACKGROUND_COLOR,
  type LayoutSpec,
  type TypographySpec,
  type VersePage,
} from "../bible/types";
import {
  isSingleLanguageOrder,
  liveCardBlockSequence,
  liveCardRect,
  liveVerseBlockOrder,
  type VerseBlockOrder,
} from "../lib/verseBlockOrder";
import type { CrusadeLanguages } from "../lib/crusadeLanguages";
import { DeclarationCard } from "./DeclarationCard";
import { verseBodyPreferWholeWordsStyle } from "../lib/verseBodyWrap";
import { verseTitleEn, verseTitleHi } from "../lib/verseTitles";
import { highlightSegments } from "../lib/highlightSegments";
import { typographyTextShadowStyle } from "../lib/cardTextShadow";
import { verseBodyEdgePadding, liveHindiTitleEdgePadding } from "../lib/verseBoxStyle";

export type VerseCardProps = {
  layout: LayoutSpec;
  typography: TypographySpec;
  page: VersePage;
  backgroundDataUrl: string | null;
  versionLabelEn: string;
  versionLabelHi: string;
  verseBlockOrder?: VerseBlockOrder;
  crusadeLanguages?: CrusadeLanguages;
};

function sectionBox(r: LayoutSpec["bodyEn"]): CSSProperties {
  return {
    width: r.width,
    height: r.height,
    boxSizing: "border-box",
    overflow: "hidden",
    flexShrink: 0,
  };
}

/** Vertical gap matching layout rects; applied as padding on row wrappers. */
function verticalGapBelow(prev: LayoutSpec["bodyEn"], next: LayoutSpec["bodyEn"]): number {
  return Math.max(0, next.y - (prev.y + prev.height));
}

const rowOuter = (padTop: number): CSSProperties => ({
  display: "flex",
  flexDirection: "row",
  width: "100%",
  flexShrink: 0,
  paddingTop: padTop,
  boxSizing: "border-box",
});

/** Verse body alignment + hyphenation helper (no text-justify / text-align-last). */
function verseBodyAlignmentStyle(
  typography: TypographySpec,
  script: "hi" | "en",
): Pick<CSSProperties, "textAlign" | "hyphens"> {
  const ta = typography.textAlign;
  if (ta === "justify") {
    return {
      textAlign: "justify",
      hyphens: script === "en" ? "auto" : "manual",
    };
  }
  return { textAlign: ta };
}

export function VerseCard({
  layout,
  typography,
  page,
  backgroundDataUrl,
  versionLabelEn,
  versionLabelHi,
  verseBlockOrder = "hi-first",
  crusadeLanguages = "hi-first",
}: VerseCardProps) {
  const [bgLoadFailed, setBgLoadFailed] = useState(false);

  useLayoutEffect(() => {
    setBgLoadFailed(false);
  }, [backgroundDataUrl]);

  if (page.declaration) {
    return (
      <DeclarationCard
        layout={layout}
        typography={typography}
        page={page}
        backgroundDataUrl={backgroundDataUrl}
        variant="live"
        verseBlockOrder={verseBlockOrder}
        crusadeLanguages={crusadeLanguages}
        crusadeEnglishCase="sentence"
      />
    );
  }

  const hasRasterBg = Boolean(backgroundDataUrl?.trim());

  const titleHiText = verseTitleHi(page, versionLabelHi);
  const titleEnText = verseTitleEn(page, versionLabelEn);

  const liveOrder = liveVerseBlockOrder(verseBlockOrder, crusadeLanguages);
  const preferWholeWords = isSingleLanguageOrder(liveOrder);
  const wholeWordBodyStyle = preferWholeWords
    ? verseBodyPreferWholeWordsStyle(typography.textAlign)
    : null;

  const blockSequence = liveCardBlockSequence(verseBlockOrder, crusadeLanguages);
  const blockRects = blockSequence.map((kind) =>
    liveCardRect(layout, kind, verseBlockOrder, crusadeLanguages),
  );
  const legibility = typographyTextShadowStyle(typography);

  return (
    <div
      className="verse-card-root"
      style={{
        width: layout.width,
        height: layout.height,
        display: "grid",
        gridTemplateColumns: "1fr",
        gridTemplateRows: "1fr",
        boxSizing: "border-box",
        color: "#ffffff",
      }}
    >
      {hasRasterBg && !bgLoadFailed ? (
        <img
          alt=""
          role="presentation"
          className="verse-card-bg"
          key={backgroundDataUrl}
          src={backgroundDataUrl!}
          draggable={false}
          decoding="sync"
          loading="eager"
          onError={() => setBgLoadFailed(true)}
          style={{
            gridRow: 1,
            gridColumn: 1,
            width: "100%",
            height: "100%",
            minWidth: 0,
            minHeight: 0,
            alignSelf: "stretch",
            justifySelf: "stretch",
            objectFit: "cover",
            objectPosition: "left top",
            userSelect: "none",
            pointerEvents: "none",
          }}
        />
      ) : (
        <div
          className="verse-card-bg"
          aria-hidden
          style={{
            gridRow: 1,
            gridColumn: 1,
            width: "100%",
            height: "100%",
            minWidth: 0,
            minHeight: 0,
            alignSelf: "stretch",
            justifySelf: "stretch",
            overflow: "hidden",
            background: DEFAULT_CARD_BACKGROUND_COLOR,
          }}
        />
      )}
      <div
        className="verse-card-content"
        style={{
          gridRow: 1,
          gridColumn: 1,
          zIndex: 1,
          width: layout.width,
          boxSizing: "border-box",
          alignSelf: "start",
          justifySelf: "start",
          paddingTop: blockRects[0]?.y ?? layout.titleHi.y,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
        }}
      >
        {blockSequence.map((kind, index) => {
          const rect = blockRects[index]!;
          const padTop =
            index === 0
              ? 0
              : verticalGapBelow(blockRects[index - 1]!, rect);

          if (kind === "titleHi") {
            return (
              <div key={kind} style={rowOuter(padTop)}>
                <div style={{ width: rect.x, flexShrink: 0 }} aria-hidden />
                <div
                  lang="hi"
                  className="verse-body-box"
                  style={{
                    ...sectionBox(rect),
                    ...liveHindiTitleEdgePadding(typography.titleFontPxHi),
                    fontFamily: typography.fontFamilyHi,
                    fontSize: typography.titleFontPxHi,
                    lineHeight: 1.35,
                    fontWeight: 600,
                    fontStyle: "normal",
                    color: typography.titleColor,
                    textAlign: typography.titleTextAlign,
                    ...legibility,
                  }}
                >
                  {titleHiText}
                </div>
              </div>
            );
          }

          if (kind === "bodyHi") {
            return (
              <div key={kind} style={rowOuter(padTop)}>
                <div style={{ width: rect.x, flexShrink: 0 }} aria-hidden />
                <div
                  lang="hi"
                  className="verse-body-box"
                  style={{
                    ...sectionBox(rect),
                    ...verseBodyEdgePadding(typography.bodyFontPxHi, "hi"),
                    display: "block",
                    fontFamily: typography.fontFamilyHi,
                    fontSize: typography.bodyFontPxHi,
                    lineHeight: typography.lineHeightHi,
                    ...(wholeWordBodyStyle ??
                      verseBodyAlignmentStyle(typography, "hi")),
                    fontWeight: 500,
                    color: typography.bodyColor,
                    ...legibility,
                  }}
                >
                  {highlightSegments(
                    page.textHi,
                    page.highlightsHi,
                    typography.highlightColor,
                  )}
                </div>
              </div>
            );
          }

          if (kind === "titleEn") {
            return (
              <div key={kind} style={rowOuter(padTop)}>
                <div style={{ width: rect.x, flexShrink: 0 }} aria-hidden />
                <div
                  style={{
                    ...sectionBox(rect),
                    fontFamily: typography.fontFamilyEn,
                    fontSize: typography.titleFontPxEn,
                    fontWeight: 600,
                    fontStyle: "normal",
                    color: typography.titleColor,
                    textAlign: typography.titleTextAlign,
                    ...legibility,
                  }}
                >
                  {titleEnText}
                </div>
              </div>
            );
          }

          return (
            <div key={kind} style={rowOuter(padTop)}>
              <div style={{ width: rect.x, flexShrink: 0 }} aria-hidden />
              <div
                lang="en"
                className="verse-body-box"
                style={{
                  ...sectionBox(rect),
                  ...verseBodyEdgePadding(typography.bodyFontPxEn, "en"),
                  display: "block",
                  overflow: "clip",
                  overflowClipMargin: "0.28em",
                  fontFamily: typography.fontFamilyEn,
                  fontSize: typography.bodyFontPxEn,
                  lineHeight: typography.lineHeightEn,
                  ...(wholeWordBodyStyle ??
                    verseBodyAlignmentStyle(typography, "en")),
                  fontWeight: 500,
                  color: typography.bodyColor,
                  ...legibility,
                }}
              >
                {highlightSegments(
                  page.textEn,
                  page.highlightsEn,
                  typography.highlightColor,
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
