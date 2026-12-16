import type { CSSProperties } from "react";

import { formatHotkey } from "../../../../lib/hotkey";
import {
  ChevronGlyph,
  CloseGlyph,
  MoveGlyph,
  StopGlyph,
} from "../../OverlayGlyphs";

import styles from "./_styles/Radial.module.css";

type RadialHubProps = {
  size: number;
  stopHotkey?: Hotkey;
  page: number;
  pageCount: number;
  onPage: (page: number) => void;
};

// The middle of the radial overlay: a move handle with stop, close and page
// buttons around it. Dim until hovered so it doesn't cover the game.
export default function RadialHub({
  size,
  stopHotkey,
  page,
  pageCount,
  onPage,
}: RadialHubProps) {
  const paged = pageCount > 1;
  // Wraps around, so the arrows never dead-end.
  const step = (delta: number) =>
    onPage((page + delta + pageCount) % pageCount);

  return (
    <div
      className={styles.hub}
      style={{ "--hub": `${size}px` } as CSSProperties}
    >
      <button
        className={`ov-btn ${styles.hubBtn} ${styles.top}`}
        onClick={() => window.electronAPI.stopAll()}
        data-tooltip={
          stopHotkey ? `Stop all (${formatHotkey(stopHotkey)})` : "Stop all"
        }
        aria-label="Stop all"
      >
        <StopGlyph />
      </button>

      {paged && (
        <button
          className={`ov-btn ${styles.hubBtn} ${styles.right}`}
          onClick={() => step(1)}
          data-tooltip="Next page"
          aria-label="Next page"
        >
          <ChevronGlyph dir="right" />
        </button>
      )}

      <button
        className={`ov-btn ${styles.hubBtn} ${styles.bottom}`}
        onClick={() => window.electronAPI.setControllerVisible(false)}
        data-tooltip="Hide overlay"
        aria-label="Hide overlay"
      >
        <CloseGlyph />
      </button>

      {paged && (
        <button
          className={`ov-btn ${styles.hubBtn} ${styles.left}`}
          onClick={() => step(-1)}
          data-tooltip="Previous page"
          aria-label="Previous page"
        >
          <ChevronGlyph dir="left" />
        </button>
      )}

      <div
        className={`ov-btn grabber ${styles.handle}`}
        data-tooltip="Drag to move"
      >
        <MoveGlyph />
      </div>

      {paged && (
        <div className={styles.dots} role="tablist" aria-label="Pages">
          {Array.from({ length: pageCount }, (_, i) => (
            <button
              key={i}
              role="tab"
              aria-selected={i === page}
              aria-label={`Page ${i + 1}`}
              className={`${styles.dot} ${i === page ? styles.dotOn : ""}`}
              onClick={() => onPage(i)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
