// Types shared by the Electron main process, the preload script and the
// renderer. Type-only: nothing here may produce runtime code.

export type Hotkey = {
  key: string; // KeyboardEvent.key, lower-cased: "a", "1", " ", "escape"
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  meta?: boolean;
};

export type Tag = {
  id: number;
  name: string;
  color: string;
};

export type Sound = {
  id: number;
  name: string;
  fileName: string;
  originalName?: string;
  url?: string; // Source link, for sounds imported from YouTube
  duration?: number;
  tagIds?: number[];

  icon?: string;
  color?: string;
  startTime?: number;
  endTime?: number;
  gain?: number;
  fadeIn?: number;
  fadeOut?: number;

  hotkey?: Hotkey;
};

export type BoardLayout = "BOARD" | "RADIAL" | "CONSTELLATION" | "HEX";

export type Board = {
  id: number;
  name: string;
  layout: BoardLayout;
  sounds: number[]; // Sound ids by slot; 0 = empty slot
};

export type Library = {
  sounds: Sound[];
  boards: Board[];
  tags: Tag[];
};

export type Settings = {
  baseColor: string;
  stopHotkey: Hotkey;
  controllerToggleHotkey: Hotkey;
  baseTutorial: boolean;
  controllerBoardId: number | null; // Board shown in the controller overlay
};

// Fields the renderer may change; id and fileName are owned by the main process.
export type SoundPatch = Partial<Omit<Sound, "id" | "fileName">> & {
  id: number;
};
export type NewBoard = Partial<Omit<Board, "id">>;
export type BoardPatch = Partial<Omit<Board, "id">> & { id: number };
export type NewTag = Omit<Tag, "id">;
export type TagPatch = Partial<Omit<Tag, "id">> & { id: number };

/** "resize" drags the bottom-right corner, "resize-left" the bottom-left. */
export type ControllerDragMode = "move" | "resize" | "resize-left";

/** One sound currently playing. `key` changes on every new play (restarts animations). */
export type NowPlaying = {
  key: number;
  /** Seconds this play lasts (trim applied), or null if it isn't known. */
  duration: number | null;
  /** When it started (Date.now()), so a window that opens mid-play can catch up. */
  startedAt: number;
};

/** What's playing, by sound id. */
export type Playing = Record<number, NowPlaying>;

export type Unsubscribe = () => void;

// The API the preload script exposes as window.electronAPI.
export type ElectronAPI = {
  // Data
  getLibrary: () => Promise<Library>;
  onLibraryChanged: (callback: (library: Library) => void) => Unsubscribe;
  getSettings: () => Promise<Settings>;
  updateSettings: (patch: Partial<Settings>) => Promise<Settings>;
  onSettingsChanged: (callback: (settings: Settings) => void) => Unsubscribe;

  // Sounds
  importSoundFile: () => Promise<Sound | null>; // Opens a file picker
  importRecording: (
    data: ArrayBuffer,
    meta: { duration: number; mimeType: string },
  ) => Promise<Sound>;
  importYoutube: (url: string) => Promise<Sound>;
  onYoutubeProgress: (callback: (percent: number) => void) => Unsubscribe;
  updateSound: (patch: SoundPatch) => Promise<Sound>;
  deleteSound: (id: number) => Promise<void>;

  // Boards
  addBoard: (board: NewBoard) => Promise<Board>;
  updateBoard: (patch: BoardPatch) => Promise<Board>;
  deleteBoard: (id: number) => Promise<void>;

  // Tags
  addTag: (tag: NewTag) => Promise<Tag>;
  updateTag: (patch: TagPatch) => Promise<Tag>;
  deleteTag: (id: number) => Promise<void>;

  // Playback requests (from hotkeys or the controller), handled by the main window
  playSound: (id: number) => Promise<void>;
  stopAll: () => Promise<void>;
  onPlaySound: (callback: (id: number) => void) => Unsubscribe;
  onStopAll: (callback: () => void) => Unsubscribe;
  // The main window reports what's playing; the overlay shows it
  reportPlayback: (playing: Playing) => Promise<void>;
  getPlayback: () => Promise<Playing>;
  onPlaybackChanged: (callback: (playing: Playing) => void) => Unsubscribe;

  // Controller overlay
  setControllerVisible: (visible: boolean) => Promise<void>;
  // The overlay page reports whether the cursor is over empty (click-through) space
  setControllerClickThrough: (passThrough: boolean) => Promise<void>;
  // Moving or resizing the overlay by its handles: the window follows the cursor until stopped
  startControllerDrag: (mode: ControllerDragMode) => Promise<void>;
  stopControllerDrag: () => Promise<void>;
  resetControllerSize: () => Promise<void>;
  onControllerVisibility: (callback: (visible: boolean) => void) => Unsubscribe;

  // Hotkeys are registered by the main process; pause them while capturing a new one
  pauseHotkeys: () => Promise<void>;
  resumeHotkeys: () => Promise<void>;

  // System
  openVolumeMixer: () => Promise<void>;
};
