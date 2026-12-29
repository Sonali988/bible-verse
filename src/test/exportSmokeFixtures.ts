import {
  CARD_LAYOUT,
  RESOLUME_CARD_LAYOUT,
  defaultResolumeTypography,
  defaultTypography,
  type VersePage,
} from "../bible/types";
import { DEFAULT_CRUSADE_ENGLISH_CASE } from "../lib/crusadeEnglishCase";
import { DEFAULT_CRUSADE_LANGUAGES } from "../lib/crusadeLanguages";
import { DEFAULT_BACKGROUND_TREATMENT } from "../lib/cardBackgroundTreatment";
import { DECLARATION_BOOK_ID } from "../lib/declarations";
import { DEFAULT_VERSE_BLOCK_ORDER } from "../lib/verseBlockOrder";
import type { ExportRasterProps } from "../export/ExportRasterHost";
import type { ExportVariant } from "../export/exportVariant";

export type ExportSmokeCase = {
  id: string;
  variant: ExportVariant;
  page: VersePage;
  verseBlockOrder: ExportRasterProps["verseBlockOrder"];
  crusadeLanguages: ExportRasterProps["crusadeLanguages"];
};

const baseHighlights = { highlightsEn: [], highlightsHi: [] };

export const EXPORT_SMOKE_HOST_PROPS: Omit<
  ExportRasterProps,
  "backgroundDataUrl"
> = {
  cardLayout: CARD_LAYOUT,
  resolumeLayout: RESOLUME_CARD_LAYOUT,
  typography: defaultTypography(),
  resolumeTypography: defaultResolumeTypography(),
  backgroundTreatment: DEFAULT_BACKGROUND_TREATMENT,
  englishLabel: "NKJV",
  labelHi: "Hindi",
  verseBlockOrder: DEFAULT_VERSE_BLOCK_ORDER,
  crusadeEnglishCase: DEFAULT_CRUSADE_ENGLISH_CASE,
  crusadeLanguages: DEFAULT_CRUSADE_LANGUAGES,
};

export const EXPORT_SMOKE_CASES: ExportSmokeCase[] = [
  {
    id: "live-hi-first",
    variant: "live",
    verseBlockOrder: "hi-first",
    crusadeLanguages: DEFAULT_CRUSADE_LANGUAGES,
    page: {
      id: "smoke-live-hi-first",
      ref: { bookId: "jhn", chapter: 3, verse: 16 },
      textEn:
        "For God so loved the world that He gave His only begotten Son, that whoever believes in Him should not perish but have everlasting life.",
      textHi:
        "क्योंकि परमेश्वर ने जगत् से ऐसा प्रेम रखा कि उसने अपना एकलौता पुत्र दे दिया, ताकि जो कोई उस पर विश्वास करे, वह नाश न हो, परन्तु अनन्त जीवन पाए।",
      ...baseHighlights,
    },
  },
  {
    id: "resolume-hi-first",
    variant: "resolume",
    verseBlockOrder: "hi-first",
    crusadeLanguages: DEFAULT_CRUSADE_LANGUAGES,
    page: {
      id: "smoke-resolume-hi-first",
      ref: { bookId: "psa", chapter: 23, verse: 1 },
      textEn: "The LORD is my shepherd; I shall not want.",
      textHi: "यहोवा मेरा चरवाहा है; मुझे किसी बात की घटी न होगी।",
      ...baseHighlights,
    },
  },
  {
    id: "resolume-crusade",
    variant: "resolume",
    verseBlockOrder: "crusade",
    crusadeLanguages: "en-first",
    page: {
      id: "smoke-resolume-crusade",
      ref: { bookId: "rom", chapter: 8, verse: 28 },
      textEn:
        "And we know that all things work together for good to those who love God.",
      textHi:
        "हम जानते हैं कि जो परमेश्वर से प्रेम रखते हैं, उनके लिये सब बातें मिलकर भलाई को ही उत्पन्न करती हैं।",
      ...baseHighlights,
    },
  },
  {
    id: "live-declaration",
    variant: "live",
    verseBlockOrder: "hi-first",
    crusadeLanguages: DEFAULT_CRUSADE_LANGUAGES,
    page: {
      id: "smoke-live-declaration",
      ref: { bookId: DECLARATION_BOOK_ID, chapter: 1, verse: 1 },
      textEn: "",
      textHi: "",
      ...baseHighlights,
      declaration: {
        topic: "Faith",
        sentences: [
          {
            en: "I am blessed and highly favored.",
            hi: "मैं आशीषित और अत्यधिक अनुग्रहित हूँ।",
          },
        ],
        declarationNumber: 1,
        language: "both",
      },
    },
  },
];