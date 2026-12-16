import SoundFace from "../../SoundFace";
import { PlayingOutline } from "../../NowPlaying";

import styles from "./_styles/Hexagon.module.css";

type HexagonTileProps = {
  sound: Sound | null;
  tileSize: number;
};

// Pointy-top hexagon in a 100 × 115 box, inset a little for the border.
const HEX_POINTS = "50,1 99,28.75 99,86.25 50,114 1,86.25 1,28.75";

// Only the hexagon itself catches the mouse (the corners of its box let
// clicks through), so the shape is drawn as an SVG polygon.
export default function HexagonTile({ sound, tileSize }: HexagonTileProps) {
  const style = { width: tileSize };

  if (!sound) {
    return (
      <div className={`${styles.hex} ${styles.empty}`} style={style}>
        <svg
          className={styles.shape}
          viewBox="0 0 100 115"
          preserveAspectRatio="none"
        >
          <polygon points={HEX_POINTS} />
        </svg>
      </div>
    );
  }

  const play = () => window.electronAPI.playSound(sound.id);

  return (
    <div
      className={styles.hex}
      style={style}
      role="button"
      tabIndex={0}
      aria-label={`Play ${sound.name}`}
      onClick={play}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") play();
      }}
    >
      <svg
        className={styles.shape}
        viewBox="0 0 100 115"
        preserveAspectRatio="none"
      >
        <polygon points={HEX_POINTS} />
      </svg>
      <PlayingOutline soundId={sound.id} shape="hex" size={tileSize} />
      <SoundFace
        sound={sound}
        shape="hex"
        size={tileSize}
        label={tileSize >= 90 ? "inside" : "none"}
        showHotkey={tileSize >= 100}
      />
    </div>
  );
}
