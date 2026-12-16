import { useRef, useState } from "react";

import { useContainerWidth } from "../../../../lib/helpers";
import HexagonTile from "./HexagonTile";
import ControllerHeader from "../ControllerHeader";

import styles from "./_styles/Hexagon.module.css";

type HexagonLayoutProps = {
  sounds: (Sound | null)[];
  settings: Settings;
};

// Horizontal padding of .rows (left + right).
const SIDE_PADDING = 20;
// Height over width of a hexagon tile (matches .hex in the CSS).
const HEX_RATIO = 1.15;

function chunk<T>(arr: T[], size: number) {
  const result: T[][] = [];
  for (let i = 0; i < arr.length; i += size)
    result.push(arr.slice(i, i + size));
  return result;
}

export default function HexagonLayout({
  sounds,
  settings,
}: HexagonLayoutProps) {
  const [tileSize, setTileSize] = useState(100);
  const ref = useRef<HTMLDivElement>(null!);
  const width = useContainerWidth(ref);

  // Honeycomb: odd rows shift right by half a tile, and rows overlap by the
  // height of a hexagon's slanted top.
  const gap = Math.round(tileSize * 0.1);
  const step = tileSize + gap;
  const columns = Math.max(
    1,
    Math.floor((width - SIDE_PADDING - step / 2 + gap) / step),
  );
  const rowOverlap = tileSize * HEX_RATIO * 0.25 - gap * 0.87;
  const rows = chunk(sounds, columns);

  return (
    <div ref={ref} className={styles.board}>
      <ControllerHeader
        settings={settings}
        size={{ value: tileSize, min: 40, max: 160, onChange: setTileSize }}
      />
      <div className={styles.rows}>
        {rows.map((row, r) => (
          <div
            key={r}
            className={styles.row}
            style={{
              gap,
              marginLeft: r % 2 === 1 ? step / 2 : 0,
              marginBottom: -rowOverlap,
            }}
          >
            {row.map((sound, i) => (
              <HexagonTile
                key={`${sound?.id ?? "empty"}-${r}-${i}`}
                sound={sound}
                tileSize={tileSize}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
