import { useEffect, useState } from "react";
import BoardLayout from "./components/Layouts/Board/BoardLayout";
import RadialLayout from "./components/Layouts/Radial/RadialLayout";
import ConstellationLayout from "./components/Layouts/Constellation/ConstellationLayout";
import HexagonLayout from "./components/Layouts/Hexagon/HexagonLayout";
import ControllerHeader from "./components/Layouts/ControllerHeader";
import { syncPlaybackFromMain } from "../store/playback";
import GlobalTooltip from "../components/Tooltip/GlobalTooltip";

export default function ControllerApp() {
  const [library, setLibrary] = useState<Library | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);

  // Load once, then follow changes pushed by the main process.
  useEffect(() => {
    const api = window.electronAPI;

    api.getLibrary().then(setLibrary);
    api.getSettings().then(setSettings);

    const unsubscribeLibrary = api.onLibraryChanged(setLibrary);
    const unsubscribeSettings = api.onSettingsChanged(setSettings);

    return () => {
      unsubscribeLibrary();
      unsubscribeSettings();
    };
  }, []);

  // Follow what the main window is playing, to light up tiles.
  useEffect(() => syncPlaybackFromMain(), []);

  // Same theme as the main window: index.css derives everything from --base-color.
  const baseColor = settings?.baseColor;
  useEffect(() => {
    if (baseColor) {
      document.documentElement.style.setProperty("--base-color", baseColor);
    }
  }, [baseColor]);

  const board = library?.boards.find(
    (b) => b.id === settings?.controllerBoardId,
  );

  const renderBody = () => {
    if (!library || !settings || !board) {
      return (
        <div className="grid-gap">
          {settings && <ControllerHeader settings={settings} stop={false} />}
          <div>No Board Loaded</div>
        </div>
      );
    }

    // Empty slots (id 0) stay as null so layouts keep their positions.
    const boardSounds = board.sounds.map(
      (id) => library.sounds.find((s) => s.id === id) ?? null,
    );
    const key = `${board.id}-${board.layout}`;

    switch (board.layout) {
      case "BOARD":
        return (
          <BoardLayout key={key} settings={settings} sounds={boardSounds} />
        );
      case "RADIAL":
        return (
          <RadialLayout key={key} settings={settings} sounds={boardSounds} />
        );
      case "HEX":
        return (
          <HexagonLayout key={key} settings={settings} sounds={boardSounds} />
        );
      case "CONSTELLATION":
        return (
          <ConstellationLayout
            key={key}
            settings={settings}
            sounds={boardSounds}
          />
        );

      default:
        return <span>Unknown layout: {String(board.layout)}</span>;
    }
  };

  return (
    <div className="backdrop">
      {renderBody()}
      <GlobalTooltip />
      <div
        className="resize-grip left"
        data-tooltip="Drag to resize, double-click to reset"
      />
      <div
        className="resize-grip"
        data-tooltip="Drag to resize, double-click to reset"
      />
    </div>
  );
}
