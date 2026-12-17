import type { CrusadeEnglishCase } from "../lib/crusadeEnglishCase";
import type { CrusadeLanguages } from "../lib/crusadeLanguages";
import type { VerseBlockOrder } from "../lib/verseBlockOrder";

type CardMode = "service" | "crusade";

type Props = {
  value: VerseBlockOrder;
  onModeChange: (mode: CardMode) => void;
  crusadeEnglishCase: CrusadeEnglishCase;
  onCrusadeEnglishCaseChange: (value: CrusadeEnglishCase) => void;
  crusadeLanguages: CrusadeLanguages;
  onCrusadeLanguagesChange: (value: CrusadeLanguages) => void;
};

export function VerseOrderControl({
  value,
  onModeChange,
  crusadeEnglishCase,
  onCrusadeEnglishCaseChange,
  crusadeLanguages,
  onCrusadeLanguagesChange,
}: Props) {
  const crusade = value === "crusade";
  const language = crusade ? crusadeLanguages : value;
  return (
    <div className="verse-order-control">
      <p className="design-toolbar__section-label">Verse Mode</p>
      <label className="toolbar-field toolbar-field--wide">
        <span>Mode</span>
        <select
          value={crusade ? "crusade" : "service"}
          onChange={(e) => onModeChange(e.target.value as CardMode)}
        >
          <option value="service">Service mode</option>
          <option value="crusade">Crusade mode</option>
        </select>
      </label>
      <label className="toolbar-field toolbar-field--wide">
        <span>Language</span>
        <select
          value={language}
          onChange={(e) =>
            onCrusadeLanguagesChange(e.target.value as CrusadeLanguages)
          }
        >
          <option value="hi-first">Hindi over English</option>
          <option value="en-first">English over Hindi</option>
          <option value="hi-only">Hindi only</option>
          <option value="en-only">English only</option>
        </select>
      </label>
      <label className="toolbar-field toolbar-field--wide">
        <span>English case</span>
        <select
          value={crusadeEnglishCase}
          onChange={(e) =>
            onCrusadeEnglishCaseChange(e.target.value as CrusadeEnglishCase)
          }
        >
          <option value="all-caps">ALL CAPS</option>
          <option value="sentence">Sentence case</option>
        </select>
      </label>
    </div>
  );
}
