import { useState } from "react";

import BoardTile from "./BoardTile";
import ControllerHeader from "../ControllerHeader";

type BoardLayoutProps = {
  settings: Settings;
  sounds: (Sound | null)[];
};

export default function BoardLayout({ settings, sounds }: BoardLayoutProps) {
  const [tileSize, setTileSize] = useState(100);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        overflow: "hidden",
      }}
    >
      <ControllerHeader
        settings={settings}
        size={{ value: tileSize, min: 40, max: 200, onChange: setTileSize }}
      />
      <div
        style={{
          display: "grid",
          flex: 1,
          minHeight: 0,
          width: "100%",
          boxSizing: "border-box",
          // Room for the hotkey badges and hover growth at the edges.
          padding: "4px 10px 10px",
          gap: 10,
          overflow: "auto",
          alignContent: "start",
          gridTemplateColumns: `repeat(auto-fill, ${tileSize}px)`,
        }}
      >
        {sounds.map((s, i) => (
          <BoardTile key={`${s?.id ?? i}-${i}`} sound={s} tileSize={tileSize} />
        ))}
      </div>
    </div>
  );
}
