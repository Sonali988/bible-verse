import { useLayoutEffect, useState, type CSSProperties } from "react";
import { DEFAULT_CARD_BACKGROUND_COLOR } from "../bible/types";
import {
  backgroundFadeOverlayStyle,
  backgroundImageBlurStyle,
  type BackgroundTreatment,
} from "../lib/cardBackgroundTreatment";

export type VerseCardBackgroundProps = {
  backgroundDataUrl: string | null;
  treatment: BackgroundTreatment;
  /** Live card uses grid placement; Resolume uses absolute fill. */
  variant: "grid" | "absolute";
  objectPosition?: string;
};

const fillBase: CSSProperties = {
  width: "100%",
  height: "100%",
  minWidth: 0,
  minHeight: 0,
  overflow: "hidden",
};

export function VerseCardBackground({
  backgroundDataUrl,
  treatment,
  variant,
  objectPosition = "left top",
}: VerseCardBackgroundProps) {
  const [bgLoadFailed, setBgLoadFailed] = useState(false);
  const url = backgroundDataUrl?.trim() ?? "";

  useLayoutEffect(() => {
    setBgLoadFailed(false);
  }, [url]);

  const hasRasterBg = Boolean(url) && !bgLoadFailed;
  const overlay = backgroundFadeOverlayStyle(treatment);
  const blur = backgroundImageBlurStyle(treatment.blurPx);

  const layerPosition: CSSProperties =
    variant === "grid"
      ? {
          gridRow: 1,
          gridColumn: 1,
          alignSelf: "stretch",
          justifySelf: "stretch",
          position: "relative",
        }
      : {
          position: "absolute",
          inset: 0,
        };

  const layerStyle: CSSProperties = {
    ...fillBase,
    ...layerPosition,
  };

  if (!hasRasterBg) {
    return (
      <div
        className="verse-card-bg verse-card-bg--fallback"
        aria-hidden
        style={{
          ...layerStyle,
          background: DEFAULT_CARD_BACKGROUND_COLOR,
        }}
      />
    );
  }

  return (
    <div className="verse-card-bg-layer" style={layerStyle} aria-hidden>
      <img
        alt=""
        role="presentation"
        className="verse-card-bg"
        key={url}
        src={url}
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
          objectPosition,
          userSelect: "none",
          pointerEvents: "none",
          transformOrigin: "center center",
          ...blur,
        }}
      />
      {overlay ? (
        <div className="verse-card-bg-fade" style={overlay} />
      ) : null}
    </div>
  );
}