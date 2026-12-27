import { useEffect, useMemo, useState } from "react";
import {
  normalizeDeclarationLanguageMode,
  pairSentences,
  parseDeclarationText,
  topicText,
  type DeclarationLanguageMode,
  type DeclarationPerCard,
  type DeclarationSentence,
  type DeclarationTopic,
} from "../lib/declarations";

export type DeclarationTopicDraft = {
  name: string;
  sentences: DeclarationSentence[];
  closingEn: string;
  closingHi: string;
  perCard: DeclarationPerCard;
  languageMode: DeclarationLanguageMode;
};

type Props = {
  open: boolean;
  /** Existing topic to edit; `null` creates a new topic. */
  topic: DeclarationTopic | null;
  onClose: () => void;
  onSave: (draft: DeclarationTopicDraft) => void;
};

const LANGUAGE_MODE_OPTIONS: { value: DeclarationLanguageMode; label: string }[] = [
  {
    value: "combined",
    label: "Hindi + English on the same card (Live & Resolume)",
  },
  {
    value: "split",
    label: "Separate cards per language (same declaration number)",
  },
];

const PER_CARD_OPTIONS: { value: string; label: string }[] = [
  { value: "auto", label: "Auto (fit as many as read well)" },
  { value: "1", label: "1 sentence per card" },
  { value: "2", label: "2 sentences per card" },
  { value: "3", label: "3 sentences per card" },
];

function perCardFromValue(value: string): DeclarationPerCard {
  return value === "1" ? 1 : value === "2" ? 2 : value === "3" ? 3 : "auto";
}

export function DeclarationTopicModal({ open, topic, onClose, onSave }: Props) {
  const [name, setName] = useState("");
  const [textEn, setTextEn] = useState("");
  const [textHi, setTextHi] = useState("");
  const [closingEn, setClosingEn] = useState("");
  const [closingHi, setClosingHi] = useState("");
  const [perCard, setPerCard] = useState<DeclarationPerCard>("auto");
  const [languageMode, setLanguageMode] =
    useState<DeclarationLanguageMode>("combined");

  useEffect(() => {
    if (!open) return;
    setName(topic?.name ?? "");
    setTextEn(topic ? topicText(topic, "en") : "");
    setTextHi(topic ? topicText(topic, "hi") : "");
    setClosingEn(topic?.closingEn ?? "");
    setClosingHi(topic?.closingHi ?? "");
    setPerCard(topic?.perCard ?? "auto");
    setLanguageMode(normalizeDeclarationLanguageMode(topic?.languageMode));
  }, [open, topic]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const parsed = useMemo(() => {
    const en = parseDeclarationText(textEn);
    const hi = parseDeclarationText(textHi);
    return {
      sentences: pairSentences(en.items, hi.items),
      enCount: en.items.length,
      hiCount: hi.items.length,
      trailingEn: en.trailing,
      trailingHi: hi.trailing,
    };
  }, [textEn, textHi]);

  if (!open) return null;

  const effectiveClosingEn = closingEn.trim() || parsed.trailingEn;
  const effectiveClosingHi = closingHi.trim() || parsed.trailingHi;
  const canSave = parsed.sentences.length > 0;
  const mismatch =
    parsed.enCount > 0 && parsed.hiCount > 0 && parsed.enCount !== parsed.hiCount;

  const save = () => {
    if (!canSave) return;
    onSave({
      name: name.trim(),
      sentences: parsed.sentences,
      closingEn: effectiveClosingEn,
      closingHi: effectiveClosingHi,
      perCard,
      languageMode,
    });
  };

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <div
        className="modal panel declaration-topic-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="declaration-topic-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal__head">
          <h2 id="declaration-topic-title">
            {topic ? "Edit declarations" : "New declarations topic"}
          </h2>
          <button
            type="button"
            className="btn btn--ghost btn--sm modal__close"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <label className="declaration-topic-modal__field">
          <span className="save-section-modal__label">Topic</span>
          <input
            type="text"
            className="save-section-modal__input"
            value={name}
            autoFocus
            placeholder="e.g. Prosperity"
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <p className="hint declaration-topic-modal__hint">
          Paste English, Hindi, or both. Numbering is removed, each sentence becomes
          its own line, and a trailing note such as (Psalm 1:3) is shown in italics.
          Sentences pair up in order across the two languages.
        </p>

        <div className="declaration-topic-modal__columns">
          <label className="declaration-topic-modal__field">
            <span className="save-section-modal__label">
              English ({parsed.enCount})
            </span>
            <textarea
              className="declaration-topic-modal__textarea"
              value={textEn}
              rows={16}
              placeholder={"1. I declare that …  (Psalm 1:3)\n2. …"}
              onChange={(e) => setTextEn(e.target.value)}
            />
          </label>
          <label className="declaration-topic-modal__field">
            <span className="save-section-modal__label">
              हिन्दी ({parsed.hiCount})
            </span>
            <textarea
              className="declaration-topic-modal__textarea"
              lang="hi"
              value={textHi}
              rows={16}
              placeholder={"1. मैं घोषणा करता हूँ …  (भजन संहिता 1:3)\n2. …"}
              onChange={(e) => setTextHi(e.target.value)}
            />
          </label>
        </div>

        {mismatch ? (
          <p className="warn">
            English has {parsed.enCount} sentences and Hindi has {parsed.hiCount}.
            Sentences pair by position, so the last ones may show a single language.
          </p>
        ) : null}

        <div className="declaration-topic-modal__columns">
          <label className="declaration-topic-modal__field">
            <span className="save-section-modal__label">
              Last text block, English (optional)
            </span>
            <input
              type="text"
              className="save-section-modal__input"
              value={closingEn}
              placeholder={parsed.trailingEn || "in Jesus Name! Amen!"}
              onChange={(e) => setClosingEn(e.target.value)}
            />
          </label>
          <label className="declaration-topic-modal__field">
            <span className="save-section-modal__label">
              Last text block, हिन्दी (optional)
            </span>
            <input
              type="text"
              className="save-section-modal__input"
              lang="hi"
              value={closingHi}
              placeholder={parsed.trailingHi || "यीशु के नाम में, आमीन!"}
              onChange={(e) => setClosingHi(e.target.value)}
            />
          </label>
        </div>

        <label className="declaration-topic-modal__field">
          <span className="save-section-modal__label">Languages on cards</span>
          <select
            className="save-section-modal__input"
            value={languageMode}
            onChange={(e) =>
              setLanguageMode(
                normalizeDeclarationLanguageMode(e.target.value),
              )
            }
          >
            {LANGUAGE_MODE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <label className="declaration-topic-modal__field">
          <span className="save-section-modal__label">Cards</span>
          <select
            className="save-section-modal__input"
            value={String(perCard)}
            onChange={(e) => setPerCard(perCardFromValue(e.target.value))}
          >
            {PER_CARD_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <div className="save-section-modal__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={!canSave}
            onClick={save}
          >
            {topic ? "Save changes" : "Save topic"}
          </button>
        </div>
      </div>
    </div>
  );
}
