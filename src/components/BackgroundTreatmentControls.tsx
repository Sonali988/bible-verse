import {
  BACKGROUND_FADE_MODE_OPTIONS,
  DEFAULT_BACKGROUND_FADE_COLOR,
  type BackgroundTreatment,
} from "../lib/cardBackgroundTreatment";

function normalizeHex(color: string, fallback: string): string {
  const s = color.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s;
  return fallback;
}

type Props = {
  value: BackgroundTreatment;
  onChange: (fn: (prev: BackgroundTreatment) => BackgroundTreatment) => void;
};

export function BackgroundTreatmentControls({ value, onChange }: Props) {
  const fadePct = Math.round(value.fadeOpacity * 100);

  return (
    <div className="bg-treatment">
      <p className="design-toolbar__section-label">Background blur &amp; fade</p>
      <p className="hint" style={{ marginTop: 0, marginBottom: "0.5rem" }}>
        Softens busy photos and tints the plate so titles and verses stay readable.
        Applies to Live, Resolume, projector output, and exports.
      </p>
      <label className="toolbar-field toolbar-field--wide">
        <span>Blur ({value.blurPx}px)</span>
        <input
          type="range"
          min={0}
          max={32}
          step={1}
          value={value.blurPx}
          onChange={(e) =>
            onChange((t) => ({ ...t, blurPx: Number(e.target.value) }))
          }
        />
      </label>
      <div className="design-toolbar__row design-toolbar__row--controls">
        <label className="toolbar-field">
          <span>Fade color</span>
          <input
            type="color"
            value={normalizeHex(value.fadeColor, DEFAULT_BACKGROUND_FADE_COLOR)}
            onChange={(e) =>
              onChange((t) => ({ ...t, fadeColor: e.target.value }))
            }
          />
        </label>
        <label className="toolbar-field toolbar-field--wide">
          <span>Strength ({fadePct}%)</span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={fadePct}
            onChange={(e) =>
              onChange((t) => ({
                ...t,
                fadeOpacity: Number(e.target.value) / 100,
              }))
            }
          />
        </label>
      </div>
      <label className="toolbar-field toolbar-field--wide">
        <span>Fade style</span>
        <select
          value={value.fadeMode}
          disabled={value.fadeOpacity <= 0}
          onChange={(e) =>
            onChange((t) => ({
              ...t,
              fadeMode: e.target.value as BackgroundTreatment["fadeMode"],
            }))
          }
        >
          {BACKGROUND_FADE_MODE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}