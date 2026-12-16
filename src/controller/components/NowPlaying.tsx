import { useNowPlaying, useProgressTiming } from "../../store/playback";

import styles from "./_styles/NowPlaying.module.css";

/** A ring drawn around a constellation node as its sound plays (SVG). */
export function PlayingRing({ soundId, r }: { soundId: number; r: number }) {
  const nowPlaying = useNowPlaying(soundId);
  const progressStyle = useProgressTiming(nowPlaying);
  if (!nowPlaying) return null;

  return (
    <g key={nowPlaying.key} aria-hidden pointerEvents="none">
      <circle r={r} className={styles.ringTrack} />
      <circle
        r={r}
        pathLength={1}
        transform="rotate(-90)"
        className={`${styles.ring} ${nowPlaying.duration === null ? styles.unknown : ""}`}
        style={progressStyle}
      />
    </g>
  );
}

const RING_PX = 3;
const OUTLINE_PAD = 4;

// Hexagon outline matching the hex tiles, starting at the top point.
const HEX_POINTS = "50,1 99,25.5 99,74.5 50,99 1,74.5 1,25.5 50,1";

// Rounded square starting at the top middle, going clockwise. `r` is the
// corner radius in the SVG's 100-unit space.
const roundedSquare = (r: number) =>
  `M50,1 H${99 - r} A${r},${r} 0 0 1 99,${1 + r} V${99 - r} A${r},${r} 0 0 1 ${99 - r},99 H${1 + r} A${r},${r} 0 0 1 1,${99 - r} V${1 + r} A${r},${r} 0 0 1 ${1 + r},1 Z`;

/**
 * A ring traced around an HTML tile (circle, rounded square or hexagon) as
 * its sound plays. Covers the tile: the tile needs `position` set. `size` is
 * the tile's width in pixels, to keep the line about 3px wide; `radius` is a
 * square tile's corner radius in pixels.
 */
export function PlayingOutline({
  soundId,
  shape,
  size,
  radius = 10,
}: {
  soundId: number;
  shape: "circle" | "rect" | "hex";
  size: number;
  radius?: number;
}) {
  // The SVG is 100 units across, drawn OUTLINE_PAD px bigger than the tile.
  const unit = 100 / (size + OUTLINE_PAD * 2);
  const strokeWidth = RING_PX * unit;
  const nowPlaying = useNowPlaying(soundId);
  const progressStyle = useProgressTiming(nowPlaying);
  if (!nowPlaying) return null;

  const className = `${styles.ring} ${nowPlaying.duration === null ? styles.unknown : ""}`;

  return (
    <svg
      key={nowPlaying.key}
      aria-hidden
      className={styles.outline}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      strokeWidth={strokeWidth}
    >
      {shape === "circle" ? (
        <>
          <circle cx={50} cy={50} r={49} className={styles.ringTrack} />
          <circle
            cx={50}
            cy={50}
            r={49}
            pathLength={1}
            transform="rotate(-90 50 50)"
            className={className}
            style={progressStyle}
          />
        </>
      ) : shape === "rect" ? (
        <>
          <path
            d={roundedSquare((radius + OUTLINE_PAD) * unit)}
            className={styles.ringTrack}
          />
          <path
            d={roundedSquare((radius + OUTLINE_PAD) * unit)}
            pathLength={1}
            className={className}
            style={progressStyle}
          />
        </>
      ) : (
        <>
          <polyline points={HEX_POINTS} className={styles.ringTrack} />
          <polyline
            points={HEX_POINTS}
            pathLength={1}
            className={className}
            style={progressStyle}
          />
        </>
      )}
    </svg>
  );
}
