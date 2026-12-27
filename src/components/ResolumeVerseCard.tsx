import {
  Fragment,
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
import { verseTitleEn, verseTitleHi } from "../lib/verseTitles";
import { highlightSegments } from "../lib/highlightSegments";
import {
  crusadeEnglishBodyTransform,
  type CrusadeEnglishCase,
} from "../lib/crusadeEnglishCase";
import type { CrusadeLanguages } from "../lib/crusadeLanguages";
import {
  isCrusadeOrder,
  isSingleLanguageOrder,
  visibleVerseScript,
  verseBodyRect,
  type VerseBlockOrder,
} from "../lib/verseBlockOrder";
import { ResolumeCrusadeVerseCard } from "./ResolumeCrusadeVerseCard";
import { DeclarationCard } from "./DeclarationCard";
import { verseBodyPreferWholeWordsStyle } from "../lib/verseBodyWrap";
import { typographyTextShadowStyle } from "../lib/cardTextShadow";
import {
  absoluteTextBox,
  resolumeTitleEdgePadding,
  verseBodyEdgePadding,
} from "../lib/verseBoxStyle";

export type ResolumeVerseCardProps = {
  layout: LayoutSpec;
  typography: TypographySpec;
  page: VersePage;
  backgroundDataUrl: string | null;
  versionLabelEn: string;
  versionLabelHi: string;
  verseBlockOrder?: VerseBlockOrder;
  crusadeEnglishCase?: CrusadeEnglishCase;
  crusadeLanguages?: CrusadeLanguages;
};

function titleFlexJustify(
  align: TypographySpec["titleTextAlign"],
): CSSProperties["justifyContent"] {
  if (align === "right") return "flex-end";
  if (align === "center") return "center";
  return "flex-start";
}

function verseBodyAlignmentStyle(
  typography: TypographySpec,
  script: "hi" | "en",
  preferWholeWords: boolean,
): Pick<CSSProperties, "textAlign" | "textAlignLast" | "hyphens" | "wordBreak" | "overflowWrap"> {
  if (preferWholeWords) {
    const base = verseBodyPreferWholeWordsStyle(typography.textAlign);
    return typography.textAlign === "justify"
      ? { ...base, textAlignLast: "left" }
      : base;
  }
  const ta = typography.textAlign;
  if (ta === "justify") {
    return {
      textAlign: "justify",
      textAlignLast: "left",
      hyphens: script === "en" ? "auto" : "manual",
    };
  }
  return { textAlign: ta };
}

export function ResolumeVerseCard({
  layout,
  typography,
  page,
  backgroundDataUrl,
  versionLabelEn,
  versionLabelHi,
  verseBlockOrder = "hi-first",
  crusadeEnglishCase = "all-caps",
  crusadeLanguages = "en-first",
}: ResolumeVerseCardProps) {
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
        variant="resolume"
        verseBlockOrder={verseBlockOrder}
        crusadeLanguages={crusadeLanguages}
        crusadeEnglishCase={crusadeEnglishCase}
      />
    );
  }

  if (isCrusadeOrder(verseBlockOrder)) {
    return (
      <ResolumeCrusadeVerseCard
        layout={layout}
        typography={typography}
        page={page}
        backgroundDataUrl={backgroundDataUrl}
        versionLabelEn={versionLabelEn}
        versionLabelHi={versionLabelHi}
        crusadeEnglishCase={crusadeEnglishCase}
        crusadeLanguages={crusadeLanguages}
      />
    );
  }

  const hasRasterBg = Boolean(backgroundDataUrl?.trim());
  const combinedTitle = layout.titleHi;
  const hiTitle = verseTitleHi(page, versionLabelHi);
  const enTitle = verseTitleEn(page, versionLabelEn);
  const preferWholeWords = isSingleLanguageOrder(verseBlockOrder);
  const visible = visibleVerseScript(verseBlockOrder);
  const singleLangCompact = isSingleLanguageOrder(verseBlockOrder);
  const bodyRectOptions = singleLangCompact
    ? { resolumeSingleLanguageCompact: true as const }
    : undefined;
  const hiBodyRect = verseBodyRect(layout, "hi", verseBlockOrder, bodyRectOptions);
  const enBodyRect = verseBodyRect(layout, "en", verseBlockOrder, bodyRectOptions);
  const enBodyTransform = crusadeEnglishBodyTransform(crusadeEnglishCase);
  const titleParts =
    visible === "en"
      ? (
          [
            {
              key: "en",
              text: enTitle,
              fontFamily: typography.fontFamilyEn,
              fontSize: typography.titleFontPxEn,
            },
          ] as const
        )
      : visible === "hi"
        ? (
            [
              {
                key: "hi",
                text: hiTitle,
                fontFamily: typography.fontFamilyHi,
                fontSize: typography.titleFontPxHi,
              },
            ] as const
          )
        : verseBlockOrder === "en-first"
          ? (
              [
                {
                  key: "en",
                  text: enTitle,
                  fontFamily: typography.fontFamilyEn,
                  fontSize: typography.titleFontPxEn,
                },
                {
                  key: "hi",
                  text: hiTitle,
                  fontFamily: typography.fontFamilyHi,
                  fontSize: typography.titleFontPxHi,
                },
              ] as const
            )
          : (
              [
                {
                  key: "hi",
                  text: hiTitle,
                  fontFamily: typography.fontFamilyHi,
                  fontSize: typography.titleFontPxHi,
                },
                {
                  key: "en",
                  text: enTitle,
                  fontFamily: typography.fontFamilyEn,
                  fontSize: typography.titleFontPxEn,
                },
              ] as const
            );
  const legibility = typographyTextShadowStyle(typography);

  return (
    <div
      className="verse-card-root verse-card-root--resolume"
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
            position: "absolute",
            inset: 0,
            background: DEFAULT_CARD_BACKGROUND_COLOR,
          }}
        />
      )}

      <div
        className="verse-card-content verse-card-content--resolume"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
        }}
      >
        <div
          className="resolume-title-box"
          style={{
            ...absoluteTextBox(combinedTitle),
            ...resolumeTitleEdgePadding(
              typography.titleFontPxHi,
              typography.titleFontPxEn,
            ),
            display: "flex",
            alignItems: "center",
            justifyContent: titleFlexJustify(typography.titleTextAlign),
            fontWeight: 600,
            color: typography.titleColor,
            textAlign: typography.titleTextAlign,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {titleParts.map((part, index) => (
            <Fragment key={part.key}>
              {index > 0 && (
                <span
                  className="resolume-title-separator"
                  aria-hidden
                  style={{
                    fontSize: titleParts[index - 1]!.fontSize,
                  }}
                />
              )}
              <span
                style={{
                  fontFamily: part.fontFamily,
                  fontSize: part.fontSize,
                  lineHeight: part.key === "hi" ? 1.35 : 1.2,
                  textTransform:
                    part.key === "en" ? enBodyTransform : undefined,
                  ...legibility,
                }}
              >
                {part.text}
              </span>
            </Fragment>
          ))}
        </div>

        {visible !== "en" && hiBodyRect.height > 0 ? (
          <div
            lang="hi"
            className="verse-body-box"
            style={{
              ...absoluteTextBox(hiBodyRect),
              ...verseBodyEdgePadding(typography.bodyFontPxHi, "hi"),
              fontFamily: typography.fontFamilyHi,
              fontSize: typography.bodyFontPxHi,
              lineHeight: typography.lineHeightHi,
              ...verseBodyAlignmentStyle(typography, "hi", preferWholeWords),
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
        ) : null}

        {visible !== "hi" && enBodyRect.height > 0 ? (
          <div
            lang="en"
            className="verse-body-box"
            style={{
              ...absoluteTextBox(enBodyRect),
              ...verseBodyEdgePadding(typography.bodyFontPxEn, "en"),
              overflow: "clip",
              overflowClipMargin: "0.28em",
              fontFamily: typography.fontFamilyEn,
              fontSize: typography.bodyFontPxEn,
              lineHeight: typography.lineHeightEn,
              ...verseBodyAlignmentStyle(typography, "en", preferWholeWords),
              textTransform: enBodyTransform,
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
        ) : null}
      </div>
    </div>
  );
}
