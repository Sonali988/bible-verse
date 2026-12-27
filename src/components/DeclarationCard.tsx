import { useLayoutEffect, useState, type CSSProperties } from "react";
import {
  DEFAULT_CARD_BACKGROUND_COLOR,
  type LayoutSpec,
  type TypographySpec,
  type VersePage,
} from "../bible/types";
import type { CrusadeEnglishCase } from "../lib/crusadeEnglishCase";
import { typographyTextShadowStyle } from "../lib/cardTextShadow";
import type { CrusadeLanguages } from "../lib/crusadeLanguages";
import {
  declarationAlign,
  declarationBlockStyle,
  declarationContentBox,
  declarationGaps,
  declarationHeadingLabel,
  declarationLineHeights,
  declarationLineStyle,
  declarationCardLanguages,
  declarationMode,
  declarationScripts,
  declarationTitleBox,
  declarationVerticalAlign,
  type DeclarationVariant,
} from "../lib/declarationLayout";
import { splitTrailingReference } from "../lib/declarations";
import type { VerseBlockOrder } from "../lib/verseBlockOrder";
import {
  absoluteTextBox,
  resolumeTitleEdgePadding,
  verseBodyEdgePadding,
} from "../lib/verseBoxStyle";

type Props = {
  layout: LayoutSpec;
  typography: TypographySpec;
  page: VersePage;
  backgroundDataUrl: string | null;
  variant: DeclarationVariant;
  verseBlockOrder: VerseBlockOrder;
  crusadeLanguages: CrusadeLanguages;
  crusadeEnglishCase: CrusadeEnglishCase;
};

function titleFlexJustify(
  align: TypographySpec["titleTextAlign"],
): CSSProperties["justifyContent"] {
  if (align === "right") return "flex-end";
  if (align === "center") return "center";
  return "flex-start";
}

function LineText({ text, italicReference }: { text: string; italicReference: boolean }) {
  const { main, ref } = splitTrailingReference(text);
  if (italicReference && ref) {
    return (
      <>
        {main}{" "}
        <em style={{ fontStyle: "italic", fontSynthesis: "style" }}>{ref}</em>
      </>
    );
  }
  return <>{text.trim()}</>;
}

/** Declaration sentences stacked sentence by sentence (Hindi over English by default). */
export function DeclarationCard({
  layout,
  typography,
  page,
  backgroundDataUrl,
  variant,
  verseBlockOrder,
  crusadeLanguages,
  crusadeEnglishCase,
}: Props) {
  const [bgLoadFailed, setBgLoadFailed] = useState(false);
  useLayoutEffect(() => {
    setBgLoadFailed(false);
  }, [backgroundDataUrl]);

  const declaration = page.declaration;
  if (!declaration) return null;
  const mode = declarationMode(verseBlockOrder);
  const languages = declarationCardLanguages(
    declaration,
    verseBlockOrder,
    crusadeLanguages,
  );
  const scripts = declarationScripts(languages);
  const titleBox = declarationTitleBox(layout, variant, mode);
  const contentBox = declarationContentBox(layout, variant, mode);
  const lineHeights = declarationLineHeights(variant, mode, typography);
  const align = declarationAlign(variant, mode);
  const englishCase = variant === "live" ? "sentence" : crusadeEnglishCase;
  const blockFontPx = Math.max(typography.bodyFontPxHi, typography.bodyFontPxEn);
  const gaps = declarationGaps(blockFontPx);
  const hasRasterBg = Boolean(backgroundDataUrl?.trim());
  const crusadeStrip = variant === "resolume" && mode === "crusade";
  const heading = declarationHeadingLabel(declaration, page.ref);
  const legibility = typographyTextShadowStyle(typography);

  return (
    <div
      className={
        variant === "resolume"
          ? "verse-card-root verse-card-root--resolume verse-card-root--declaration"
          : "verse-card-root verse-card-root--declaration"
      }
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
            objectPosition: crusadeStrip ? "center" : "left top",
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
        className="verse-card-content verse-card-content--declaration"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
        }}
      >
        <div
          className={
            variant === "resolume" ? "resolume-title-box declaration-card-title" : "declaration-card-title"
          }
          style={{
            ...absoluteTextBox(titleBox),
            ...(variant === "resolume"
              ? resolumeTitleEdgePadding(
                  typography.titleFontPxHi,
                  typography.titleFontPxEn,
                )
              : {}),
            display: "flex",
            alignItems: "center",
            justifyContent:
              crusadeStrip ? "center" : titleFlexJustify(typography.titleTextAlign),
            fontWeight: 600,
            color: typography.titleColor,
            textAlign: crusadeStrip ? "center" : typography.titleTextAlign,
            overflow: "hidden",
          }}
        >
          <span
            lang="en"
            style={{
              fontFamily: typography.fontFamilyEn,
              fontSize: typography.titleFontPxEn,
              lineHeight: 1.2,
              ...legibility,
            }}
          >
            {heading}
          </span>
        </div>

        <div
          className="verse-card-content declaration-stack"
          style={{
            ...absoluteTextBox(contentBox),
            display: "flex",
            flexDirection: "column",
            justifyContent: declarationVerticalAlign(),
            gap: gaps.group,
            overflow: "hidden",
            boxSizing: "border-box",
          }}
        >
          {(declaration?.sentences ?? []).map((sentence, index) => {
            const lines = scripts.filter((script) => sentence[script].trim());
            if (lines.length === 0) return null;
            return (
              <div
                key={index}
                className="declaration-sentence"
                style={declarationBlockStyle(blockFontPx)}
              >
                {lines.map((script) => {
                  const fontPx =
                    script === "hi"
                      ? typography.bodyFontPxHi
                      : typography.bodyFontPxEn;
                  return (
                    <div
                      key={script}
                      lang={script}
                      className={`declaration-line declaration-line--${script} verse-body-box`}
                      style={{
                        ...declarationLineStyle({
                          script,
                          fontPx,
                          family:
                            script === "hi"
                              ? typography.fontFamilyHi
                              : typography.fontFamilyEn,
                          lineHeight: script === "hi" ? lineHeights.hi : lineHeights.en,
                          align,
                          englishCase,
                          color: typography.bodyColor,
                        }),
                        ...verseBodyEdgePadding(fontPx, script),
                        ...legibility,
                      }}
                    >
                      <LineText
                        text={sentence[script]}
                        italicReference={!declaration?.closing}
                      />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}