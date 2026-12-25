import { Fragment, useLayoutEffect, useMemo, useState } from "react";
import {
  DEFAULT_CARD_BACKGROUND_COLOR,
  type LayoutSpec,
  type TypographySpec,
  type VersePage,
} from "../bible/types";
import {
  crusadeEnglishBodyTransform,
  type CrusadeEnglishCase,
} from "../lib/crusadeEnglishCase";
import {
  crusadeHindiAbove,
  crusadeShowsEnglish,
  crusadeShowsHindi,
  type CrusadeLanguages,
} from "../lib/crusadeLanguages";
import {
  crusadeBodyPaddingStyle,
  crusadeResolumeRects,
  crusadeSizesFromTypography,
  CRUSADE_LINE_HEIGHT_EN,
  CRUSADE_LINE_HEIGHT_HI,
  CRUSADE_TITLE_FONT_PX,
} from "../lib/crusadeResolumeLayout";
import { highlightSegments } from "../lib/highlightSegments";
import { verseTitleEn, verseTitleHi } from "../lib/verseTitles";
import { absoluteTextBox } from "../lib/verseBoxStyle";

export type ResolumeCrusadeVerseCardProps = {
  layout: LayoutSpec;
  typography: TypographySpec;
  page: VersePage;
  backgroundDataUrl: string | null;
  versionLabelEn: string;
  versionLabelHi: string;
  crusadeEnglishCase: CrusadeEnglishCase;
  crusadeLanguages?: CrusadeLanguages;
};

export function ResolumeCrusadeVerseCard({
  layout,
  typography,
  page,
  backgroundDataUrl,
  versionLabelEn,
  versionLabelHi,
  crusadeEnglishCase,
  crusadeLanguages = "en-first",
}: ResolumeCrusadeVerseCardProps) {
  const [bgLoadFailed, setBgLoadFailed] = useState(false);

  useLayoutEffect(() => {
    setBgLoadFailed(false);
  }, [backgroundDataUrl]);

  const hasRasterBg = Boolean(backgroundDataUrl?.trim());
  const showEn = crusadeShowsEnglish(crusadeLanguages);
  const showHi = crusadeShowsHindi(crusadeLanguages);
  const hindiAbove = crusadeHindiAbove(crusadeLanguages);
  const enTitle = verseTitleEn(page, versionLabelEn);
  const enTextTransform = crusadeEnglishBodyTransform(crusadeEnglishCase);
  const hiTitle = verseTitleHi(page, versionLabelHi);

  const sizes = useMemo(
    () =>
      crusadeSizesFromTypography(
        page,
        layout,
        typography,
        crusadeEnglishCase,
        crusadeLanguages,
      ),
    [page, layout, typography, crusadeEnglishCase, crusadeLanguages],
  );

  const rects = useMemo(
    () => crusadeResolumeRects(layout, sizes, crusadeLanguages),
    [layout, sizes, crusadeLanguages],
  );

  const titleFontEn = CRUSADE_TITLE_FONT_PX;
  const titleFontHi = CRUSADE_TITLE_FONT_PX;

  const titleParts = useMemo(() => {
    type Part = {
      key: "hi" | "en";
      text: string;
      fontFamily: string;
      fontSize: number;
    };
    const parts: Part[] = [];
    const addHi = () => {
      if (showHi && hiTitle.trim()) {
        parts.push({
          key: "hi",
          text: hiTitle,
          fontFamily: typography.fontFamilyHi,
          fontSize: titleFontHi,
        });
      }
    };
    const addEn = () => {
      if (showEn && enTitle.trim()) {
        parts.push({
          key: "en",
          text: enTitle,
          fontFamily: typography.fontFamilyEn,
          fontSize: titleFontEn,
        });
      }
    };
    if (hindiAbove) {
      addHi();
      addEn();
    } else {
      addEn();
      addHi();
    }
    return parts;
  }, [
    showHi,
    showEn,
    hiTitle,
    enTitle,
    hindiAbove,
    typography.fontFamilyHi,
    typography.fontFamilyEn,
    titleFontHi,
    titleFontEn,
  ]);

  return (
    <div
      className="verse-card-root verse-card-root--resolume verse-card-root--crusade"
      style={{
        width: layout.width,
        height: layout.height,
        position: "relative",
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
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center",
            userSelect: "none",
            pointerEvents: "none",
          }}
        />
      ) : (
        <div
          className="verse-card-bg"
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            background: DEFAULT_CARD_BACKGROUND_COLOR,
          }}
        />
      )}

      <div
        className="verse-card-content verse-card-content--crusade"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
        }}
      >
        <div
          className="crusade-title-box"
          style={{
            ...absoluteTextBox(rects.title),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexWrap: "nowrap",
            gap: 0,
            fontWeight: 700,
            color: typography.titleColor,
            textAlign: "center",
            overflow: "hidden",
          }}
        >
          {titleParts.map((part, index) => (
            <Fragment key={part.key}>
              {index > 0 ? (
                <span
                  className="resolume-title-separator"
                  aria-hidden
                  style={{ fontSize: titleParts[index - 1]!.fontSize }}
                />
              ) : null}
              <span
                lang={part.key === "hi" ? "hi" : undefined}
                style={{
                  fontFamily: part.fontFamily,
                  fontSize: part.fontSize,
                  lineHeight: part.key === "hi" ? 1.25 : 1.15,
                  textTransform:
                    part.key === "en" ? enTextTransform : undefined,
                }}
              >
                {part.text}
              </span>
            </Fragment>
          ))}
        </div>

        {(hindiAbove
          ? [
              sizes.hiBodyHeight > 0 ? "hi" : null,
              sizes.enBodyHeight > 0 ? "en" : null,
            ]
          : [
              sizes.enBodyHeight > 0 ? "en" : null,
              sizes.hiBodyHeight > 0 ? "hi" : null,
            ]
        ).map((script) => {
          if (script === "en") {
            return (
              <div
                key="en"
                lang="en"
                className="verse-body-box crusade-verse-body crusade-verse-body--en"
                style={{
                  ...absoluteTextBox(rects.bodyEn),
                  ...crusadeBodyPaddingStyle(sizes.bodyFontPxEn, "en"),
                  fontFamily: typography.fontFamilyEn,
                  fontSize: sizes.bodyFontPxEn,
                  lineHeight: CRUSADE_LINE_HEIGHT_EN,
                  textAlign: "center",
                  textTransform: enTextTransform,
                  wordBreak: "normal",
                  overflowWrap: "normal",
                  hyphens: "none",
                  fontWeight: 500,
                  color: typography.bodyColor,
                }}
              >
                {highlightSegments(
                  page.textEn,
                  page.highlightsEn,
                  typography.highlightColor,
                )}
              </div>
            );
          }
          if (script === "hi") {
            return (
              <div
                key="hi"
                lang="hi"
                className="verse-body-box crusade-verse-body crusade-verse-body--hi"
                style={{
                  ...absoluteTextBox(rects.bodyHi),
                  ...crusadeBodyPaddingStyle(sizes.bodyFontPxHi, "hi"),
                  fontFamily: typography.fontFamilyHi,
                  fontSize: sizes.bodyFontPxHi,
                  lineHeight: CRUSADE_LINE_HEIGHT_HI,
                  textAlign: "center",
                  wordBreak: "normal",
                  overflowWrap: "normal",
                  hyphens: "none",
                  fontWeight: 500,
                  color: typography.bodyColor,
                }}
              >
                {highlightSegments(
                  page.textHi,
                  page.highlightsHi,
                  typography.highlightColor,
                )}
              </div>
            );
          }
          return null;
        })}
      </div>
    </div>
  );
}