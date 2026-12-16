import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@iconify/react";

import ControllerHeader from "../ControllerHeader";
import HotkeyComponent from "../../../../components/Hotkey/HotkeyComponent";
import MusicNoteIcon from "../../../../icons/MusicNoteIcon";
import { PlayingRing } from "../../NowPlaying";
import { useViewport } from "../../../useViewport";

import styles from "./_styles/Constellation.module.css";

type ConstellationLayoutProps = {
  settings: Settings;
  sounds: (Sound | null)[];
};

type Node = { id: number; x: number; y: number; sound: Sound | null };
type Connection = { from: number; to: number };
type Camera = { x: number; y: number; zoom: number };

// Height taken by the floating title bar, and space kept free around the
// edge for drift and the name labels.
const HEADER = 54;
const MARGIN = 48;
// Sunflower-seed spacing, pushed outward a little to use the whole window.
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

// Small fixed offset per slot so the pattern looks scattered, not drawn.
function jitter(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x) - 0.5;
}

/**
 * Spreads the slots over the window, the same way every time: slot N always
 * lands in the same spot for a given window size, so nothing jumps when the
 * library changes.
 */
function placeNodes(
  sounds: (Sound | null)[],
  width: number,
  height: number,
  minGap: number,
): Node[] {
  const rx = Math.max(40, width / 2 - MARGIN);
  const ry = Math.max(40, (height - HEADER) / 2 - MARGIN);
  const cy = HEADER / 2;
  const n = sounds.length;

  const nodes = sounds.map((sound, i) => {
    if (n === 1) return { id: i, sound, x: 0, y: cy };
    const t = Math.min(1, ((i + 0.5) / n) ** 0.4 + jitter(i + 1) * 0.12);
    const angle = i * GOLDEN_ANGLE + jitter(i + 7) * 0.5;
    return {
      id: i,
      sound,
      x: Math.cos(angle) * t * rx,
      y: cy + Math.sin(angle) * t * ry,
    };
  });

  // Nudge nodes that ended up too close apart, staying inside the window.
  for (let pass = 0; pass < 40; pass++) {
    let moved = false;
    for (let a = 0; a < n; a++) {
      for (let b = a + 1; b < n; b++) {
        const A = nodes[a];
        const B = nodes[b];
        const dx = B.x - A.x || 0.01;
        const dy = B.y - A.y;
        const dist = Math.hypot(dx, dy);
        if (dist >= minGap) continue;
        const push = (minGap - dist) / 2 / dist;
        A.x -= dx * push;
        A.y -= dy * push;
        B.x += dx * push;
        B.y += dy * push;
        moved = true;
      }
    }
    for (const node of nodes) {
      node.x = Math.max(-rx, Math.min(rx, node.x));
      node.y = Math.max(cy - ry, Math.min(cy + ry, node.y));
    }
    if (!moved) break;
  }

  return nodes;
}

// Links each node to its two nearest neighbours.
function connect(nodes: Node[]): Connection[] {
  const connections: Connection[] = [];
  const seen = new Set<string>();

  for (const node of nodes) {
    const nearest = nodes
      .filter((n) => n.id !== node.id)
      .sort(
        (a, b) =>
          (a.x - node.x) ** 2 +
          (a.y - node.y) ** 2 -
          ((b.x - node.x) ** 2 + (b.y - node.y) ** 2),
      )
      .slice(0, 2);

    for (const other of nearest) {
      const key = [node.id, other.id].sort((a, b) => a - b).join("-");
      if (seen.has(key)) continue;
      seen.add(key);
      connections.push({ from: node.id, to: other.id });
    }
  }
  return connections;
}

function drift(id: number, time: number) {
  return {
    x: Math.sin(time * 0.8 + id * 12) * 12 + Math.cos(time * 1.4 + id * 5) * 6,
    y: Math.cos(time * 0.7 + id * 9) * 12 + Math.sin(time * 1.3 + id * 7) * 6,
  };
}

const HOME: Camera = { x: 0, y: 0, zoom: 1 };

export default function ConstellationLayout({
  settings,
  sounds,
}: ConstellationLayoutProps) {
  const { width, height } = useViewport();
  const [camera, setCamera] = useState<Camera>(HOME);
  const [hoverId, setHoverId] = useState(-1);
  const [time, setTime] = useState(0);
  const drag = useRef<{
    x: number;
    y: number;
    camX: number;
    camY: number;
  } | null>(null);

  // Node size follows the window, within limits.
  const r = Math.max(18, Math.min(30, Math.min(width, height) * 0.055));

  useEffect(() => {
    let raf: number;
    const loop = () => {
      setTime((t) => t + 0.01);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const nodes = useMemo(
    // Room for two nodes, their drift, and a name label between them.
    () => placeNodes(sounds, width, height, r * 2 + 40),
    [sounds, width, height, r],
  );
  const connections = useMemo(() => connect(nodes), [nodes]);
  const at = (node: Node) => {
    const d = drift(node.id, time);
    return { x: node.x + d.x, y: node.y + d.y };
  };

  return (
    <>
      <ControllerHeader settings={settings} onTop />

      {/* The whole area pans and zooms, so it never lets clicks through. */}
      <div
        data-overlay-solid
        className={styles.network}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            camX: camera.x,
            camY: camera.y,
          };
        }}
        onPointerMove={(e) => {
          const start = drag.current;
          if (!start) return;
          setCamera((c) => ({
            ...c,
            x: start.camX + e.clientX - start.x,
            y: start.camY + e.clientY - start.y,
          }));
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onDoubleClick={() => setCamera(HOME)}
        onWheel={(e) =>
          setCamera((c) => ({
            ...c,
            zoom: Math.min(
              3,
              Math.max(0.3, c.zoom * Math.exp(-e.deltaY * 0.0015)),
            ),
          }))
        }
      >
        <svg
          className={styles.map}
          viewBox={`${-width / 2} ${-height / 2} ${width} ${height}`}
        >
          <g
            transform={`translate(${camera.x}, ${camera.y}) scale(${camera.zoom})`}
          >
            {connections.map(({ from, to }) => {
              const a = at(nodes[from]);
              const b = at(nodes[to]);
              const lit = hoverId === from || hoverId === to;
              return (
                <line
                  key={`${from}-${to}`}
                  className={lit ? styles.lit : undefined}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                />
              );
            })}

            {/* The hovered node is drawn last, so its label sits on top. */}
            {[...nodes]
              .sort(
                (a, b) => Number(a.id === hoverId) - Number(b.id === hoverId),
              )
              .map((node) => {
                const { x, y } = at(node);
                const sound = node.sound;

                if (!sound) {
                  return (
                    <circle
                      key={node.id}
                      className={styles.emptyNode}
                      cx={x}
                      cy={y}
                      r={4}
                    />
                  );
                }

                const hovered = hoverId === node.id;
                const iconSize = r * 1.1;
                const color = sound.color || "white";

                return (
                  <g
                    key={node.id}
                    className={`${styles.node} ${hovered ? styles.hovered : ""}`}
                    transform={`translate(${x}, ${y})`}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      window.electronAPI.playSound(sound.id);
                    }}
                    onPointerEnter={() => setHoverId(node.id)}
                    onPointerLeave={() => setHoverId(-1)}
                    role="button"
                    aria-label={`Play ${sound.name}`}
                  >
                    <g className={styles.grow}>
                      <PlayingRing soundId={sound.id} r={r + 4} />
                      <circle className={styles.disc} r={r} />
                      {sound.icon ? (
                        <Icon
                          icon={sound.icon}
                          x={-iconSize / 2}
                          y={-iconSize / 2}
                          width={iconSize}
                          height={iconSize}
                          style={{ color, pointerEvents: "none" }}
                        />
                      ) : (
                        <MusicNoteIcon
                          x={-iconSize / 2}
                          y={-iconSize / 2}
                          width={iconSize}
                          height={iconSize}
                          style={{ fill: color, pointerEvents: "none" }}
                        />
                      )}
                    </g>

                    {hovered && (
                      <>
                        <foreignObject
                          x={-90}
                          y={r + 8}
                          width={180}
                          height={26}
                          pointerEvents="none"
                        >
                          <div className={styles.labelBox}>
                            <span className={`truncate ${styles.label}`}>
                              {sound.name}
                            </span>
                          </div>
                        </foreignObject>
                        {sound.hotkey && (
                          <foreignObject
                            x={r * 0.45}
                            y={-r - 14}
                            width={140}
                            height={24}
                            pointerEvents="none"
                          >
                            <HotkeyComponent hotkey={sound.hotkey} compact />
                          </foreignObject>
                        )}
                      </>
                    )}
                  </g>
                );
              })}
          </g>
        </svg>
      </div>
    </>
  );
}
