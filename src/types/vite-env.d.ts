import type * as Shared from "../shared/types";
export {};

// The data model lives in src/shared/types.ts (shared with the Electron main
// process). These globals let renderer code use the types without importing them.
declare global {
  // Injected by Vite from package.json (see vite.config.ts)
  const __APP_VERSION__: string;

  type Hotkey = Shared.Hotkey;
  type Tag = Shared.Tag;
  type Sound = Shared.Sound;
  type Board = Shared.Board;
  type BoardLayoutType = Shared.BoardLayout;
  type Library = Shared.Library;
  type Settings = Shared.Settings;

  interface Window {
    electronAPI: Shared.ElectronAPI;
  }
}
