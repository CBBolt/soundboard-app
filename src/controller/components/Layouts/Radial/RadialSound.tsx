import type { CSSProperties } from "react";

import SoundFace from "../../SoundFace";
import { PlayingOutline } from "../../NowPlaying";

import styles from "./_styles/Radial.module.css";

type RadialSoundProps = {
  size: number;
  labelWidth: number;
  x: number;
  y: number;
  sound: Sound | null;
};

// One sound on the ring. The circle's centre sits exactly on the orbit; the
// name hangs below it and the hotkey sits on its rim, so neither one shifts
// the circle.
export default function RadialSound({
  size,
  labelWidth,
  x,
  y,
  sound,
}: RadialSoundProps) {
  const style = {
    width: size,
    height: size,
    left: `calc(50% + ${x}px)`,
    top: `calc(50% + ${y}px)`,
    "--label-width": `${labelWidth}px`,
  } as CSSProperties;

  if (!sound) {
    return <div className={`${styles.sound} ${styles.empty}`} style={style} />;
  }

  return (
    <button
      className={styles.sound}
      style={style}
      onClick={() => window.electronAPI.playSound(sound.id)}
      aria-label={`Play ${sound.name}`}
    >
      <PlayingOutline soundId={sound.id} shape="circle" size={size} />
      <SoundFace
        sound={sound}
        shape="circle"
        size={size}
        label="below"
        showHotkey
      />
    </button>
  );
}
