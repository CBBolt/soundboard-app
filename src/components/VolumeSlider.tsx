import { useRef } from "react";

import styles from "../styles/VolumeSlider.module.css";

type VolumeSliderProps = {
  /** 0–1 */
  value: number;
  onChange: (value: number) => void;
  label?: string;
};

const STEP = 0.01;
const BIG_STEP = 0.1;

const clamp = (v: number) => Math.min(1, Math.max(0, v));

// A horizontal volume slider: drag, click, or use the arrow keys.
export default function VolumeSlider({
  value,
  onChange,
  label = "Volume",
}: VolumeSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const percent = Math.round(clamp(value) * 100);

  const valueAt = (clientX: number) => {
    const rect = trackRef.current!.getBoundingClientRect();
    return clamp((clientX - rect.left) / rect.width);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    onChange(valueAt(e.clientX));
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      onChange(valueAt(e.clientX));
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? BIG_STEP : STEP;
    const next =
      e.key === "ArrowRight" || e.key === "ArrowUp"
        ? value + step
        : e.key === "ArrowLeft" || e.key === "ArrowDown"
          ? value - step
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? 1
              : null;
    if (next === null) return;
    e.preventDefault();
    onChange(clamp(Math.round(next * 100) / 100));
  };

  return (
    <div className={styles.slider}>
      <div
        ref={trackRef}
        className={styles.track}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${percent}%`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onKeyDown={onKeyDown}
      >
        <div className={styles.fill} style={{ width: `${percent}%` }} />
        <div className={styles.thumb} style={{ left: `${percent}%` }} />
      </div>
      <span className={styles.value}>{percent}%</span>
    </div>
  );
}
