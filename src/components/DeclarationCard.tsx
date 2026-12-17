import { useLayoutEffect, useState } from "react";
import {
  DEFAULT_CARD_BACKGROUND_COLOR,
  type LayoutSpec,
  type TypographySpec,
  type VersePage,
} from "../bible/types";
import type { CrusadeEnglishCase } from "../lib/crusadeEnglishCase";
import { activeCardLanguages, type CrusadeLanguages } from "../lib/crusadeLanguages";
import {
  declarationAlign,
  declarationBlockStyle,
  declarationBox,
  declarationGaps,
  declarationLineHeights,
  declarationLineStyle,
  declarationMode,
  declarationScripts,
  declarationVerticalAlign,
  type DeclarationVariant,
} from "../lib/declarationLayout";
import { splitTrailingReference } from "../lib/declarations";
import type { VerseBlockOrder } from "../lib/verseBlockOrder";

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
  const mode = declarationMode(verseBlockOrder);
  const languages = activeCardLanguages(verseBlockOrder, crusadeLanguages);
  const scripts = declarationScripts(languages);
  const box = declarationBox(layout, variant, mode);
  const lineHeights = declarationLineHeights(variant, mode, typography);
  const align = declarationAlign(declaration?.closing);
  const englishCase = variant === "live" ? "sentence" : crusadeEnglishCase;
  const blockFontPx = Math.max(typography.bodyFontPxHi, typography.bodyFontPxEn);
  const gaps = declarationGaps(blockFontPx);
  const hasRasterBg = Boolean(backgroundDataUrl?.trim());
  const crusadeStrip = variant === "resolume" && mode === "crusade";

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
        className="verse-card-content declaration-stack"
        style={{
          position: "absolute",
          left: box.x,
          top: box.y,
          width: box.width,
          height: box.height,
          zIndex: 1,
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
              {lines.map((script) => (
                <div
                  key={script}
                  lang={script}
                  className={`declaration-line declaration-line--${script}`}
                  style={declarationLineStyle({
                    script,
                    fontPx:
                      script === "hi"
                        ? typography.bodyFontPxHi
                        : typography.bodyFontPxEn,
                    family:
                      script === "hi"
                        ? typography.fontFamilyHi
                        : typography.fontFamilyEn,
                    lineHeight: script === "hi" ? lineHeights.hi : lineHeights.en,
                    align,
                    englishCase,
                    color: typography.bodyColor,
                  })}
                >
                  <LineText
                    text={sentence[script]}
                    italicReference={!declaration?.closing}
                  />
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
