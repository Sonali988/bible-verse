import {
  CARD_TEXT_SHADOW_OPTIONS,
  DEFAULT_TEXT_SHADOW_COLOR,
  type CardTextShadow,
} from "../lib/cardTextShadow";
import type { LayoutSpec, Rect, TypographySpec } from "../bible/types";

export type DesignToolbarMode = "live" | "resolume";

type Props = {
  mode?: DesignToolbarMode;
  layout: LayoutSpec;
  onUpdateLayout: (fn: (prev: LayoutSpec) => LayoutSpec) => void;
  typography: TypographySpec;
  onUpdateTypography: (fn: (prev: TypographySpec) => TypographySpec) => void;
  onResetDesign: () => void;
};

type RectKey = keyof Pick<
  LayoutSpec,
  "titleEn" | "bodyEn" | "titleHi" | "bodyHi"
>;

function normalizeHex(color: string, fallback: string): string {
  const s = color.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s;
  return fallback;
}

function Num({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  disabled = false,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
}) {
  return (
    <label className="toolbar-field">
      <span>{label}</span>
      <input
        type="number"
        value={Number.isFinite(value) ? value : 0}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

function patchRect(
  layout: LayoutSpec,
  key: RectKey,
  patch: Partial<Rect>,
): LayoutSpec {
  return {
    ...layout,
    [key]: { ...layout[key], ...patch },
  };
}

function RectFields({
  rectKey,
  layout,
  onUpdateLayout,
}: {
  rectKey: RectKey;
  layout: LayoutSpec;
  onUpdateLayout: Props["onUpdateLayout"];
}) {
  const rect = layout[rectKey];
  return (
    <div className="design-toolbar__row design-toolbar__row--controls">
      <Num
        label="X"
        value={rect.x}
        min={0}
        max={layout.width}
        onChange={(x) => onUpdateLayout((l) => patchRect(l, rectKey, { x }))}
      />
      <Num
        label="Y"
        value={rect.y}
        min={0}
        max={layout.height}
        onChange={(y) => onUpdateLayout((l) => patchRect(l, rectKey, { y }))}
      />
      <Num
        label="W"
        value={rect.width}
        min={40}
        max={layout.width}
        onChange={(width) =>
          onUpdateLayout((l) =>
            patchRect(l, rectKey, { width: Math.max(40, width) }),
          )
        }
      />
      <Num
        label="H"
        value={rect.height}
        min={24}
        max={layout.height}
        onChange={(height) =>
          onUpdateLayout((l) =>
            patchRect(l, rectKey, { height: Math.max(24, height) }),
          )
        }
      />
    </div>
  );
}

export function DesignToolbar({
  mode = "live",
  layout,
  onUpdateLayout,
  typography,
  onUpdateTypography,
  onResetDesign,
}: Props) {
  const isResolume = mode === "resolume";
  const ariaLabel = isResolume
    ? "Resolume card layout and typography"
    : "Live card layout and typography";

  return (
    <div className="design-toolbar" aria-label={ariaLabel}>
      <div className="design-toolbar__row design-toolbar__row--reset">
        <button type="button" className="btn btn--ghost" onClick={onResetDesign}>
          {isResolume ? "Reset Resolume design to defaults" : "Reset Live design to defaults"}
        </button>
      </div>

      <p className="design-toolbar__section-label">Canvas</p>
      <div className="design-toolbar__row design-toolbar__row--controls">
        <Num
          label="Width (px)"
          value={layout.width}
          min={320}
          max={8192}
          onChange={(width) =>
            onUpdateLayout((l) => ({ ...l, width: Math.max(320, width) }))
          }
        />
        <Num
          label="Height (px)"
          value={layout.height}
          min={240}
          max={8192}
          onChange={(height) =>
            onUpdateLayout((l) => ({ ...l, height: Math.max(240, height) }))
          }
        />
      </div>

      <p className="design-toolbar__section-label">
        {isResolume ? "Combined title box" : "Hindi title box"}
      </p>
      <RectFields rectKey="titleHi" layout={layout} onUpdateLayout={onUpdateLayout} />

      <p className="design-toolbar__section-label">Hindi verse box</p>
      <RectFields rectKey="bodyHi" layout={layout} onUpdateLayout={onUpdateLayout} />

      {!isResolume && (
        <>
          <p className="design-toolbar__section-label">English title box</p>
          <RectFields rectKey="titleEn" layout={layout} onUpdateLayout={onUpdateLayout} />
        </>
      )}

      <p className="design-toolbar__section-label">English verse box</p>
      <RectFields rectKey="bodyEn" layout={layout} onUpdateLayout={onUpdateLayout} />

      <p className="design-toolbar__section-label">Fonts</p>
      <div className="design-toolbar__row design-toolbar__row--fonts">
        <label className="toolbar-field toolbar-field--wide">
          <span>English font (CSS)</span>
          <input
            type="text"
            value={typography.fontFamilyEn}
            onChange={(e) =>
              onUpdateTypography((t) => ({
                ...t,
                fontFamilyEn: e.target.value,
              }))
            }
          />
        </label>
        <label className="toolbar-field toolbar-field--wide">
          <span>Hindi font (CSS)</span>
          <input
            type="text"
            value={typography.fontFamilyHi}
            onChange={(e) =>
              onUpdateTypography((t) => ({
                ...t,
                fontFamilyHi: e.target.value,
              }))
            }
          />
        </label>
      </div>

      <p className="design-toolbar__section-label">Colors &amp; title align</p>
      <div className="design-toolbar__row design-toolbar__row--controls">
        <label className="toolbar-field">
          <span>Title color</span>
          <input
            type="color"
            value={normalizeHex(typography.titleColor, "#ffffff")}
            onChange={(e) => onUpdateTypography((t) => ({ ...t, titleColor: e.target.value }))}
          />
        </label>
        <label className="toolbar-field">
          <span>Title align</span>
          <select
            value={typography.titleTextAlign}
            onChange={(e) =>
              onUpdateTypography((t) => ({
                ...t,
                titleTextAlign: e.target.value as TypographySpec["titleTextAlign"],
              }))
            }
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </label>
        <label className="toolbar-field">
          <span>Verse color</span>
          <input
            type="color"
            value={normalizeHex(typography.bodyColor, "#ffffff")}
            onChange={(e) => onUpdateTypography((t) => ({ ...t, bodyColor: e.target.value }))}
          />
        </label>
        <label className="toolbar-field">
          <span>Highlight color</span>
          <input
            type="color"
            value={normalizeHex(typography.highlightColor, "#f1a600")}
            onChange={(e) =>
              onUpdateTypography((t) => ({ ...t, highlightColor: e.target.value }))
            }
          />
        </label>
      </div>

      <p className="design-toolbar__section-label">Text shadow</p>
      <p className="hint" style={{ marginTop: 0, marginBottom: "0.5rem" }}>
        Wide cloudy glow behind title and verses. Default cloud color is white;
        on bright blue or white plates, pick a dark navy or black cloud so white
        lettering stays sharp.{" "}
        {CARD_TEXT_SHADOW_OPTIONS.find((o) => o.value === typography.textShadow)
          ?.hint ?? ""}
      </p>
      <div className="design-toolbar__row design-toolbar__row--controls">
        <label className="toolbar-field toolbar-field--wide">
          <span>Preset (title + verses)</span>
          <select
            value={typography.textShadow ?? "none"}
            onChange={(e) =>
              onUpdateTypography((t) => ({
                ...t,
                textShadow: e.target.value as CardTextShadow,
              }))
            }
          >
            {CARD_TEXT_SHADOW_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="toolbar-field">
          <span>Shadow / cloud color</span>
          <input
            type="color"
            disabled={typography.textShadow === "none"}
            value={normalizeHex(
              typography.textShadowColor,
              DEFAULT_TEXT_SHADOW_COLOR,
            )}
            onChange={(e) =>
              onUpdateTypography((t) => ({
                ...t,
                textShadowColor: e.target.value,
              }))
            }
          />
        </label>
      </div>
    </div>
  );
}
