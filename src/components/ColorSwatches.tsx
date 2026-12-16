import { PRESET_COLORS } from "../lib/colors";

import styles from "../styles/ColorSwatches.module.css";

type Props = {
  value: string;
  onChange: (color: string) => void;
  /** Leave out presets that don't suit (e.g. white as an accent). */
  exclude?: string[];
  label?: string;
};

// Preset color swatches plus a custom color picker (the rainbow swatch).
export default function ColorSwatches({
  value,
  onChange,
  exclude = [],
  label = "Color",
}: Props) {
  const current = value.toLowerCase();
  const presets = PRESET_COLORS.filter((p) => !exclude.includes(p.color));
  const isPreset = presets.some((p) => p.color === current);

  return (
    <div className={styles.swatches} role="radiogroup" aria-label={label}>
      {presets.map((p) => (
        <button
          key={p.color}
          type="button"
          role="radio"
          aria-checked={current === p.color}
          aria-label={p.name}
          data-tooltip={p.name}
          className={`${styles.swatch} ${current === p.color ? styles.on : ""}`}
          style={{ background: p.color }}
          onClick={() => onChange(p.color)}
        />
      ))}
      <label
        className={`${styles.swatch} ${styles.custom} ${isPreset ? "" : styles.on}`}
        data-tooltip="Custom color"
        style={isPreset ? undefined : { background: current }}
      >
        <input
          type="color"
          aria-label="Custom color"
          value={current}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    </div>
  );
}
