import { Icon } from "@iconify/react";

import HotkeyComponent from "../../components/Hotkey/HotkeyComponent";
import MusicNoteIcon from "../../icons/MusicNoteIcon";

import styles from "./_styles/SoundFace.module.css";

export type TileShape = "circle" | "rect" | "hex";

type SoundFaceProps = {
  sound: Sound;
  shape: TileShape;
  /** Tile width in pixels. */
  size: number;
  /** Name under the tile (radial) or inside it along the bottom (grid, hex). */
  label: "below" | "inside" | "none";
  showHotkey: boolean;
};

const ICON_SCALE: Record<TileShape, number> = {
  circle: 0.55,
  rect: 0.38,
  hex: 0.34,
};

/**
 * What's drawn on an overlay tile: the sound's icon in its color, its hotkey as
 * a keycap badge on the rim, and its name in a small pill. The tile itself
 * (shape, border, hover) belongs to the layout; it needs `position` set.
 */
export default function SoundFace({
  sound,
  shape,
  size,
  label,
  showHotkey,
}: SoundFaceProps) {
  const iconSize = size * ICON_SCALE[shape];
  const iconStyle = { width: iconSize, height: iconSize };
  const color = sound.color || "white";

  return (
    <>
      <span
        className={`${styles.icon} ${label === "inside" ? styles.lift : ""} ${styles[shape]}`}
      >
        {sound.icon ? (
          <Icon icon={sound.icon} style={{ ...iconStyle, color }} />
        ) : (
          <MusicNoteIcon style={{ ...iconStyle, fill: color }} />
        )}
      </span>

      {showHotkey && sound.hotkey && (
        <span className={`${styles.hotkey} ${styles[shape]}`}>
          <HotkeyComponent hotkey={sound.hotkey} compact />
        </span>
      )}

      {label !== "none" && (
        <span
          className={`truncate ${styles.label} ${styles[label]} ${styles[shape]}`}
          data-tooltip={sound.name}
          data-tooltip-overflow
        >
          {sound.name}
        </span>
      )}
    </>
  );
}
