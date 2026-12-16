import { globalShortcut } from "electron";

import type { Hotkey, Library, Settings } from "../src/shared/types.js";

type Actions = {
  playSound: (id: number) => void;
  stopAll: () => void;
  toggleController: () => void;
};

// Owns every global shortcut. Call sync() whenever sounds or settings change;
// it re-registers from scratch, so removed or changed hotkeys stop firing.
export class HotkeyManager {
  private paused = false;
  private library: Library = { sounds: [], boards: [], tags: [] };
  private settings: Settings | null = null;

  constructor(private actions: Actions) {}

  sync(library: Library, settings: Settings) {
    this.library = library;
    this.settings = settings;
    if (!this.paused) this.registerAll();
  }

  // While the user is recording a new hotkey, existing ones must not fire.
  pause() {
    this.paused = true;
    globalShortcut.unregisterAll();
  }

  resume() {
    this.paused = false;
    this.registerAll();
  }

  private registerAll() {
    globalShortcut.unregisterAll();
    if (!this.settings) return;

    this.register(this.settings.stopHotkey, this.actions.stopAll);
    this.register(
      this.settings.controllerToggleHotkey,
      this.actions.toggleController,
    );

    for (const sound of this.library.sounds) {
      if (sound.hotkey) {
        this.register(sound.hotkey, () => this.actions.playSound(sound.id));
      }
    }
  }

  private register(hotkey: Hotkey | undefined, callback: () => void) {
    const accelerator = toAccelerator(hotkey);
    if (!accelerator) return;

    try {
      if (!globalShortcut.register(accelerator, callback)) {
        console.warn(`Hotkey ${accelerator} is already used by another app`);
      }
    } catch (err) {
      console.warn(`Hotkey ${accelerator} is not valid`, err);
    }
  }
}

// KeyboardEvent.key names (lower-cased) that differ from Electron's accelerator names.
const KEY_NAMES: Record<string, string> = {
  " ": "Space",
  "+": "Plus",
  esc: "Escape",
  escape: "Escape",
  enter: "Enter",
  tab: "Tab",
  backspace: "Backspace",
  delete: "Delete",
  insert: "Insert",
  home: "Home",
  end: "End",
  pageup: "PageUp",
  pagedown: "PageDown",
  arrowup: "Up",
  arrowdown: "Down",
  arrowleft: "Left",
  arrowright: "Right",
};

export function toAccelerator(hotkey?: Hotkey): string | null {
  const key = hotkey?.key?.toLowerCase();
  if (!key) return null;

  const parts: string[] = [];
  if (hotkey!.ctrl) parts.push("CommandOrControl");
  if (hotkey!.alt) parts.push("Alt");
  if (hotkey!.shift) parts.push("Shift");
  if (hotkey!.meta) parts.push("Super");

  parts.push(
    KEY_NAMES[key] ?? (key.length === 1 ? key.toUpperCase() : capitalize(key)),
  );
  return parts.join("+");
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
