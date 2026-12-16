import type { Settings } from "../../src/shared/types.js";
import { pick, readJson, writeJsonAtomic } from "./jsonFile.js";

const DEFAULT_SETTINGS: Settings = {
  baseColor: "#ffffff",
  stopHotkey: { key: "escape", shift: true },
  controllerToggleHotkey: { key: "a", ctrl: true, shift: true },
  baseTutorial: false,
  controllerBoardId: null,
};

const SETTINGS_FIELDS = Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[];

type Listener = (settings: Settings) => void;

export class SettingsStore {
  private data: Settings;
  private listeners = new Set<Listener>();

  constructor(private file: string) {
    const raw = readJson<unknown>(file, {});
    const stored =
      raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};

    // Unknown keys (e.g. old VoiceMeeter device settings) are dropped.
    this.data = {
      ...DEFAULT_SETTINGS,
      ...pick(stored as Settings, SETTINGS_FIELDS),
    };
    writeJsonAtomic(this.file, this.data);
  }

  get(): Settings {
    return this.data;
  }

  update(patch: Partial<Settings>): Settings {
    this.data = { ...this.data, ...pick(patch, SETTINGS_FIELDS) };
    writeJsonAtomic(this.file, this.data);
    for (const listener of this.listeners) listener(this.data);
    return this.data;
  }

  onChange(listener: Listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
