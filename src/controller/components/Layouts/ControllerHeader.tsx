import { useRef } from "react";

import { useContainerWidth } from "../../../lib/helpers";
import { formatHotkey } from "../../../lib/hotkey";
import { CloseGlyph, MoveGlyph, StopGlyph } from "../OverlayGlyphs";

type SizeControl = {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
};

type ControllerHeaderProps = {
  settings: Settings;
  /** Show the stop-all button. */
  stop?: boolean;
  /** Float above the layout instead of taking up its own row. */
  onTop?: boolean;
  /** Tile-size slider, for layouts that support it. */
  size?: SizeControl;
};

// Below this width the header drops its "Size" label so it stays on one row.
const COMPACT_WIDTH = 320;
// Below this width the header splits into two rows: move + stop, then size + close.
const NARROW_WIDTH = 180;

/** The overlay's title bar: move handle, stop, size slider, close. */
export default function ControllerHeader({
  settings,
  stop = true,
  onTop = false,
  size,
}: ControllerHeaderProps) {
  const ref = useRef<HTMLDivElement>(null!);
  const width = useContainerWidth(ref);
  const compact = width < COMPACT_WIDTH;
  const narrow = width > 0 && width < NARROW_WIDTH;

  return (
    <div
      ref={ref}
      className={`titlebar ${onTop ? "on-top" : ""} ${narrow ? "narrow" : ""}`}
    >
      <div className="ov-btn grabber" data-tooltip="Drag to move">
        <MoveGlyph />
      </div>

      {stop && (
        <button
          className="ov-btn titlebar-stop"
          onClick={() => window.electronAPI.stopAll()}
          data-tooltip={
            settings.stopHotkey
              ? `Stop all (${formatHotkey(settings.stopHotkey)})`
              : "Stop all"
          }
          aria-label="Stop all"
        >
          <StopGlyph />
        </button>
      )}

      {narrow && size && <div className="titlebar-break" />}

      {size ? (
        <label className="titlebar-size">
          {!compact && "Size"}
          <input
            type="range"
            min={size.min}
            max={size.max}
            step={10}
            value={size.value}
            onChange={(e) => size.onChange(Number(e.target.value))}
            aria-label="Tile size"
          />
        </label>
      ) : (
        <div className="titlebar-spacer" />
      )}

      <button
        className="ov-btn titlebar-close"
        onClick={() => window.electronAPI.setControllerVisible(false)}
        data-tooltip="Hide overlay"
        aria-label="Hide overlay"
      >
        <CloseGlyph />
      </button>
    </div>
  );
}
