import { useState } from "react";

import { useViewport } from "../../../useViewport";

import RadialHub from "./RadialHub";
import RadialSound from "./RadialSound";

type RadialLayoutProps = {
  settings: Settings;
  sounds: (Sound | null)[];
};

// Sounds per page. Sizes are worked out for a full ring of this many, so a
// page with fewer sounds looks the same, just with wider gaps.
const PER_PAGE = 8;
// Room under each circle for its name label, and around the window edge.
const LABEL_SPACE = 30;
const EDGE = 8;

// Circle size, orbit radius and hub size that fit a ring of 8 in the window.
function ringGeometry(width: number, height: number) {
  const half = Math.min(width, height) / 2;
  const room = half - LABEL_SPACE - EDGE; // orbit + half a circle must fit

  // Neighbours on a ring of 8 are 2·r·sin(π/8) apart; keep a gap between them,
  // wide enough for a name label and a hotkey badge.
  const spacing = 2 * Math.sin(Math.PI / PER_PAGE);
  const fitsRing = (room * spacing - 24) / (1 + spacing / 2);

  const sound = Math.max(28, Math.min(110, half * 0.28, fitsRing));
  const orbit = room - sound / 2;

  // The hub fills the middle, leaving a gap before the sounds start.
  const hub = Math.max(96, Math.min(sound * 2, (orbit - sound / 2 - 16) * 2));

  return { sound, orbit, hub };
}

export default function RadialLayout({ settings, sounds }: RadialLayoutProps) {
  const { width, height } = useViewport();
  const [rawPage, setPage] = useState(0);

  const pageCount = Math.max(1, Math.ceil(sounds.length / PER_PAGE));
  // Clamp during render so removing sounds never leaves an empty page selected.
  const page = Math.min(rawPage, pageCount - 1);
  const visible = sounds.slice(page * PER_PAGE, (page + 1) * PER_PAGE);

  const { sound: soundSize, orbit, hub } = ringGeometry(width, height);

  return (
    <>
      <RadialHub
        size={hub}
        stopHotkey={settings.stopHotkey}
        page={page}
        pageCount={pageCount}
        onPage={setPage}
      />

      {visible.map((sound, index) => {
        // Start at 12 o'clock and go clockwise.
        const angle = (index / visible.length) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(angle) * orbit;
        // Narrow enough to clear the neighbours and stay inside the window.
        const labelWidth = Math.min(
          soundSize * 1.9,
          orbit * 0.8,
          2 * (width / 2 - Math.abs(x) - EDGE),
        );
        return (
          <RadialSound
            key={`${page}-${index}-${sound?.id ?? "empty"}`}
            sound={sound}
            x={x}
            y={Math.sin(angle) * orbit}
            size={soundSize}
            labelWidth={labelWidth}
          />
        );
      })}
    </>
  );
}
