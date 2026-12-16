import { audioEngine } from "../audio/AudioEngine";
import { formatHotkey } from "../lib/hotkey";
import { useLibrary } from "../store/library";
import { uiActions, useUI } from "../store/ui";
import HotkeyComponent from "./Hotkey/HotkeyComponent";

import GearIcon from "../icons/GearIcon";
import OverlayIcon from "../icons/OverlayIcon";
import QuestionIcon from "../icons/QuestionIcon";
import SpeakerIcon from "../icons/SpeakerIcon";
import SquareIcon from "../icons/SquareIcon";

import styles from "./_styles/ActionsBar.module.css";

/** The app's header: title on the left, actions on the right. */
export default function ActionsBar() {
  const settings = useLibrary((s) => s.settings);
  const overlay = useUI((s) => s.controllerVisible);
  const stopHotkey = settings?.stopHotkey;

  return (
    <header className={styles.header}>
      <h1 className={styles.title}>Soundboard</h1>

      <div className={styles.actions}>
        <button
          // The main process confirms the change via onControllerVisibility.
          onClick={() => window.electronAPI.setControllerVisible(!overlay)}
          className={overlay ? "selected" : ""}
          data-tooltip={overlay ? "Hide the overlay" : "Show the overlay"}
          data-tour="overlay-controller"
        >
          <OverlayIcon
            className="icon fill sml"
            style={{ fill: overlay ? "var(--accent)" : "" }}
          />
        </button>
        <button
          onClick={() => uiActions.openModal("audio")}
          data-tooltip="Audio routing"
          data-tour="audio-routing"
        >
          <SpeakerIcon className="icon sml stroke" />
        </button>
        <button
          onClick={() => uiActions.openModal("help")}
          data-tooltip="Help"
          data-tour="help"
        >
          <QuestionIcon className="icon sml fill" />
        </button>
        <button
          onClick={() => uiActions.openModal("settings")}
          data-tooltip="Settings"
          data-tour="settings"
        >
          <GearIcon className="icon sml stroke" />
        </button>
        <button
          className={`danger ${styles.stop}`}
          onClick={audioEngine.stopAll}
          data-tooltip={
            stopHotkey
              ? `Stop all sounds (${formatHotkey(stopHotkey)})`
              : "Stop all sounds"
          }
          aria-label="Stop all sounds"
        >
          <SquareIcon
            className="icon fill sml"
            style={{ fill: "var(--danger)" }}
          />
          <span className={styles.stopLabel}>Stop all</span>
          {stopHotkey && (
            <span className={styles.stopLabel}>
              <HotkeyComponent hotkey={stopHotkey} />
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
