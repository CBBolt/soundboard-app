import { useEffect, useRef } from "react";

import { libraryActions, useLibrary } from "../../store/library";
import ColorSwatches from "../ColorSwatches";
import HotkeyField from "../Hotkey/HotkeyField";
import Modal from "./Modal";

import GearIcon from "../../icons/GearIcon";

import styles from "./_styles/SettingsModal.module.css";

// Same as the main process's defaults (electron/storage/settings.ts).
const DEFAULT_STOP_HOTKEY: Hotkey = { key: "escape", shift: true };
const DEFAULT_OVERLAY_HOTKEY: Hotkey = { key: "a", ctrl: true, shift: true };

const COLOR_SAVE_DELAY = 300; // ms; the color picker fires while dragging

type Props = {
  onClose: () => void;
};

// Every change saves right away.
export default function SettingsModal({ onClose }: Props) {
  const settings = useLibrary((s) => s.settings);

  const save = (patch: Partial<Settings>) =>
    libraryActions.updateSettings(patch, "");

  // The color previews instantly and saves once the picker settles.
  const colorTimer = useRef<number | undefined>(undefined);
  const setColor = (color: string) => {
    document.documentElement.style.setProperty("--base-color", color);
    window.clearTimeout(colorTimer.current);
    colorTimer.current = window.setTimeout(
      () => save({ baseColor: color }),
      COLOR_SAVE_DELAY,
    );
  };
  useEffect(() => {
    const timer = colorTimer;
    return () => window.clearTimeout(timer.current);
  }, []);

  if (!settings) return null;

  return (
    <Modal
      isOpen
      onClose={onClose}
      header={
        <>
          <GearIcon className="icon stroke" />
          <h2>Settings</h2>
        </>
      }
      footer={
        <button className="primary" onClick={onClose}>
          Done
        </button>
      }
    >
      <div className={styles.body}>
        <section className={styles.section}>
          <h3>Appearance</h3>
          <div className={styles.row}>
            <div className={styles.label}>
              <span>Accent color</span>
              <span className="muted">Buttons, highlights and the overlay</span>
            </div>
            <div className={styles.control}>
              <ColorSwatches
                label="Accent color"
                value={settings.baseColor}
                exclude={["#ffffff"]}
                onChange={setColor}
              />
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <h3>Hotkeys</h3>
          <p className={`muted ${styles.note}`}>
            These work in every app, even when Soundboard isn't focused.
          </p>
          <div className={styles.row}>
            <div className={styles.label}>
              <span>Stop all</span>
              <span className="muted">Stops every sound that's playing</span>
            </div>
            <HotkeyField
              ownerId="stop"
              value={settings.stopHotkey}
              defaultValue={DEFAULT_STOP_HOTKEY}
              onChange={(hotkey) =>
                save({ stopHotkey: hotkey ?? DEFAULT_STOP_HOTKEY })
              }
            />
          </div>
          <div className={styles.row}>
            <div className={styles.label}>
              <span>Show/hide overlay</span>
              <span className="muted">Opens or closes the overlay</span>
            </div>
            <HotkeyField
              ownerId="overlay"
              value={settings.controllerToggleHotkey}
              defaultValue={DEFAULT_OVERLAY_HOTKEY}
              onChange={(hotkey) =>
                save({
                  controllerToggleHotkey: hotkey ?? DEFAULT_OVERLAY_HOTKEY,
                })
              }
            />
          </div>
        </section>
      </div>
    </Modal>
  );
}
