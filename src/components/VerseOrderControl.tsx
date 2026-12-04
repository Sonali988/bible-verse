import type { CrusadeEnglishCase } from "../lib/crusadeEnglishCase";
import type { VerseBlockOrder } from "../lib/verseBlockOrder";

type Props = {
  value: VerseBlockOrder;
  onChange: (order: VerseBlockOrder) => void;
  crusadeEnglishCase: CrusadeEnglishCase;
  onCrusadeEnglishCaseChange: (value: CrusadeEnglishCase) => void;
};

export function VerseOrderControl({
  value,
  onChange,
  crusadeEnglishCase,
  onCrusadeEnglishCaseChange,
}: Props) {
  const isCrusade = value === "crusade";

  return (
    <div className="verse-order-control">
      <p className="design-toolbar__section-label">Verse order</p>
      <label className="toolbar-field toolbar-field--wide">
        <span>Layout (Live unchanged in Crusade mode)</span>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as VerseBlockOrder)}
        >
          <option value="hi-first">Hindi above English</option>
          <option value="en-first">English above Hindi</option>
          <option value="hi-only">Hindi only</option>
          <option value="en-only">English only</option>
          <option value="crusade">Crusade (Resolume only)</option>
        </select>
      </label>
      {isCrusade ? (
        <label className="toolbar-field toolbar-field--wide">
          <span>Crusade English verse</span>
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
      ) : null}
    </div>
  );
}
