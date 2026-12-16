import type { CSSProperties } from "react";

import SoundFace from "../../SoundFace";
import { PlayingOutline } from "../../NowPlaying";

import styles from "./_styles/BoardTile.module.css";

type BoardTileProps = {
  sound: Sound | null;
  tileSize: number;
};

// Corner radius, shared with the now-playing outline so they line up.
const RADIUS = 14;

export default function BoardTile({ sound, tileSize }: BoardTileProps) {
  const style = {
    width: tileSize,
    height: tileSize,
    borderRadius: RADIUS,
  } as CSSProperties;

  if (!sound) {
    return <div className={`${styles.tile} ${styles.empty}`} style={style} />;
  }

  return (
    <button
      className={styles.tile}
      style={style}
      onClick={() => window.electronAPI.playSound(sound.id)}
      aria-label={`Play ${sound.name}`}
    >
      <PlayingOutline
        soundId={sound.id}
        shape="rect"
        size={tileSize}
        radius={RADIUS}
      />
      <SoundFace
        sound={sound}
        shape="rect"
        size={tileSize}
        label={tileSize >= 80 ? "inside" : "none"}
        showHotkey={tileSize >= 90}
      />
    </button>
  );
}
