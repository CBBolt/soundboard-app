import { useEffect, useRef, useState } from "react";

import HotkeyComponent from "./HotkeyComponent";
import {
  findConflict,
  hotkeyFromEvent,
  hotkeyProblem,
  hotkeysEqual,
} from "../../lib/hotkey";
import { useHotkeyOwners } from "../../store/library";

import styles from "./_styles/HotkeyField.module.css";

type Props = {
  value: Hotkey | undefined;
  onChange: (hotkey: Hotkey | undefined) => void;
  /** What this hotkey belongs to (see useHotkeyOwners), so it doesn't conflict with itself. */
  ownerId: string;
  /** If set, the hotkey can be reset to this instead of removed. */
  defaultValue?: Hotkey;
};

// Shows a hotkey and records a new one in place: click Change, press the
// combo, then Enter (or Save). Esc or clicking elsewhere cancels.
export default function HotkeyField({
  value,
  onChange,
  ownerId,
  defaultValue,
}: Props) {
  const owners = useHotkeyOwners();
  const [recording, setRecording] = useState(false);
  const [pending, setPending] = useState<Hotkey | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const problem = pending && hotkeyProblem(pending);
  const conflict = pending && findConflict(pending, owners, ownerId);
  const canSave = !!pending && !problem && !conflict;

  const stop = () => {
    setRecording(false);
    setPending(null);
  };

  const save = () => {
    if (!canSave) return;
    onChange(pending);
    stop();
  };

  // The latest save, for the key listener (set up once per recording).
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });

  useEffect(() => {
    if (!recording) return;

    // The app's own global hotkeys would fire instead of being recorded.
    void window.electronAPI.pauseHotkeys();

    const onKeyDown = (e: KeyboardEvent) => {
      // Keep the keys from typing, clicking buttons or closing the modal.
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;

      const modifiers = e.ctrlKey || e.shiftKey || e.altKey || e.metaKey;
      if (!modifiers && e.code === "Escape") return stop();
      if (!modifiers && (e.code === "Enter" || e.code === "NumpadEnter")) {
        return saveRef.current();
      }

      const hotkey = hotkeyFromEvent(e);
      if (hotkey) setPending(hotkey);
    };

    // Clicking anywhere else cancels, so only one field records at a time.
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) stop();
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("pointerdown", onPointerDown, true);
      void window.electronAPI.resumeHotkeys();
    };
  }, [recording]);

  const isDefault =
    defaultValue && value ? hotkeysEqual(value, defaultValue) : false;

  let message: React.ReactNode = null;
  if (recording) {
    if (conflict) {
      message = (
        <span className={styles.error}>Already used by “{conflict.label}”</span>
      );
    } else if (problem) {
      message = <span className={styles.error}>{problem}</span>;
    } else if (pending) {
      message = "Press Enter to save, or keep trying combos. Esc cancels.";
    } else {
      message = "Hold Ctrl, Alt, Shift or Win and press a key. Esc cancels.";
    }
  }

  return (
    <div ref={rootRef} className={styles.root}>
      <div className={`${styles.field} ${recording ? styles.recording : ""}`}>
        <div className={styles.keys} aria-live="polite">
          {recording ? (
            pending ? (
              <HotkeyComponent hotkey={pending} />
            ) : (
              <span className={styles.prompt}>Press a key combo…</span>
            )
          ) : value ? (
            <HotkeyComponent hotkey={value} />
          ) : (
            <span className="muted">Not set</span>
          )}
        </div>

        {recording ? (
          <>
            <button className="ghost" onClick={stop}>
              Cancel
            </button>
            <button className="primary" disabled={!canSave} onClick={save}>
              Save
            </button>
          </>
        ) : (
          <>
            <button className="ghost" onClick={() => setRecording(true)}>
              {value ? "Change" : "Set hotkey"}
            </button>
            {defaultValue
              ? !isDefault && (
                  <button
                    className="ghost"
                    onClick={() => onChange(defaultValue)}
                  >
                    Reset
                  </button>
                )
              : value && (
                  <button
                    className="ghost danger"
                    onClick={() => onChange(undefined)}
                  >
                    Remove
                  </button>
                )}
          </>
        )}
      </div>
      {message && <div className={styles.message}>{message}</div>}
    </div>
  );
}
