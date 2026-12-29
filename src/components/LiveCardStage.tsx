import type { CSSProperties } from "react";
import {
  mergePageTypography,
  type LayoutSpec,
  type TypographySpec,
  type VersePage,
} from "../bible/types";
import type { CrusadeLanguages } from "../lib/crusadeLanguages";
import {
  DEFAULT_BACKGROUND_TREATMENT,
  type BackgroundTreatment,
} from "../lib/cardBackgroundTreatment";
import type { VerseBlockOrder } from "../lib/verseBlockOrder";
import { VerseCard } from "./VerseCard";

type Props = {
  page: VersePage;
  layout: LayoutSpec;
  typography: TypographySpec;
  backgroundDataUrl: string | null;
  backgroundTreatment?: BackgroundTreatment;
  versionLabelEn: string;
  versionLabelHi: string;
  verseBlockOrder: VerseBlockOrder;
  crusadeLanguages?: CrusadeLanguages;
  /** Horizontal scale of the card inside its box (1 = native pixels). */
  scale: number;
  /** Vertical scale; defaults to `scale` (uniform). */
  scaleY?: number;
  className?: string;
  style?: CSSProperties;
};

/** Renders a Live VerseCard at layout size, optionally CSS-scaled to fit. */
export function LiveCardStage({
  page,
  layout,
  typography,
  backgroundDataUrl,
  backgroundTreatment = DEFAULT_BACKGROUND_TREATMENT,
  versionLabelEn,
  versionLabelHi,
  verseBlockOrder,
  crusadeLanguages,
  scale,
  scaleY = scale,
  className,
  style,
}: Props) {
  const effective = mergePageTypography(typography, page, "typographySizes");
  const scaledW = Math.max(1, Math.round(layout.width * scale));
  const scaledH = Math.max(1, Math.round(layout.height * scaleY));

  return (
    <div
      className={className}
      style={{
        width: scaledW,
        height: scaledH,
        overflow: "hidden",
        flexShrink: 0,
        ...style,
      }}
    >
      <div
        style={{
          width: layout.width,
          height: layout.height,
          transform: `scale(${scale}, ${scaleY})`,
          transformOrigin: "top left",
        }}
      >
        <VerseCard
          layout={layout}
          typography={effective}
          page={page}
          backgroundDataUrl={backgroundDataUrl}
          backgroundTreatment={backgroundTreatment}
          versionLabelEn={page.versionLabelEn ?? versionLabelEn}
          versionLabelHi={page.versionLabelHi ?? versionLabelHi}
          verseBlockOrder={verseBlockOrder}
          crusadeLanguages={crusadeLanguages}
        />
      </div>
    </div>
  );
}
