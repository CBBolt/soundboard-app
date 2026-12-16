import { useMemo } from "react";
import { create } from "zustand";
import { useShallow } from "zustand/react/shallow";

import type {
  BoardPatch,
  NewBoard,
  NewTag,
  SoundPatch,
  TagPatch,
} from "../shared/types";
import type { HotkeyOwner } from "../lib/hotkey";
import { getSoundDuration } from "../lib/sound";
import { errorMessage, notify } from "./notifications";

const api = window.electronAPI;

type LibraryState = {
  ready: boolean;
  sounds: Sound[];
  boards: Board[];
  tags: Tag[];
  settings: Settings | null;
};

const initialState: LibraryState = {
  ready: false,
  sounds: [],
  boards: [],
  tags: [],
  settings: null,
};

// Mirror of the main process's data. The main process is the source of truth:
// actions call it, and it pushes the result back via the change listeners
// set up in loadLibrary().
export const useLibrary = create<LibraryState>()(() => initialState);

// Runs an action, reporting success or failure as a notification.
// Resolves to undefined when the action failed.
async function attempt<T>(
  action: () => Promise<T>,
  success?: string,
): Promise<T | undefined> {
  try {
    const result = await action();
    if (success) notify("INFO", success);
    return result;
  } catch (err) {
    console.error(err);
    notify("ERROR", errorMessage(err));
    return undefined;
  }
}

// Loads everything once and keeps the store in sync. Returns a cleanup function.
export function loadLibrary() {
  const unsubscribeLibrary = api.onLibraryChanged((library) =>
    useLibrary.setState(library),
  );
  const unsubscribeSettings = api.onSettingsChanged((settings) =>
    useLibrary.setState({ settings }),
  );

  Promise.all([api.getLibrary(), api.getSettings()])
    .then(([library, settings]) =>
      useLibrary.setState({ ...library, settings, ready: true }),
    )
    .catch((err) => {
      notify("ERROR", `Failed to load your library: ${errorMessage(err)}`);
      useLibrary.setState({ ready: true });
    });

  return () => {
    unsubscribeLibrary();
    unsubscribeSettings();
  };
}

// #region Actions

export const libraryActions = {
  // Sounds
  importSoundFile: () =>
    attempt(async () => {
      const sound = await api.importSoundFile();
      if (!sound) return null; // Picker cancelled

      // The duration is needed to schedule clips and fades.
      const duration = await getSoundDuration(sound.id).catch(() => undefined);
      const saved = duration
        ? await api.updateSound({ id: sound.id, duration })
        : sound;
      notify("INFO", "Sound added!");
      return saved;
    }),

  importRecording: (blob: Blob, duration: number, mimeType: string) =>
    attempt(
      async () =>
        api.importRecording(await blob.arrayBuffer(), { duration, mimeType }),
      "Recording saved!",
    ),

  importYoutube: (url: string) =>
    attempt(() => api.importYoutube(url), "Sound added!"),

  updateSound: (patch: SoundPatch) =>
    attempt(() => api.updateSound(patch), "Sound updated!"),

  deleteSound: (id: number) =>
    attempt(() => api.deleteSound(id), "Sound deleted!"),

  // Boards
  addBoard: (board: NewBoard) =>
    attempt(() => api.addBoard(board), "Board added!"),

  // Saves a board edit as it happens, without a notification. The store
  // updates right away so drags and renames feel instant; if saving fails,
  // the library is reloaded so the screen matches what was stored.
  saveBoard: async (patch: BoardPatch) => {
    useLibrary.setState((s) => ({
      boards: s.boards.map((b) => (b.id === patch.id ? { ...b, ...patch } : b)),
    }));
    try {
      await api.updateBoard(patch);
    } catch (err) {
      console.error(err);
      notify("ERROR", `Couldn't save the board: ${errorMessage(err)}`);
      api
        .getLibrary()
        .then((library) => useLibrary.setState(library))
        .catch(console.error);
    }
  },

  deleteBoard: (id: number) =>
    attempt(() => api.deleteBoard(id), "Board deleted!"),

  // The board shown on the controller overlay; null shows none.
  // No notification: the overlay toggle shows the new state.
  setOverlayBoard: (id: number | null) =>
    attempt(() => api.updateSettings({ controllerBoardId: id })),

  // Tags
  addTag: (tag: NewTag) => attempt(() => api.addTag(tag), "Tag added!"),
  updateTag: (patch: TagPatch) =>
    attempt(() => api.updateTag(patch), "Tag updated!"),
  deleteTag: (id: number) => attempt(() => api.deleteTag(id), "Tag deleted!"),

  // Settings
  updateSettings: (patch: Partial<Settings>, success = "Settings saved!") =>
    attempt(() => api.updateSettings(patch), success),
};

// #endregion

// #region Derived data
// Selectors that build new arrays use useShallow, which compares their items;
// otherwise every store change would look like a new value and re-render.

export const useTagsFor = (tagIds: number[] | undefined) =>
  useLibrary(useShallow((s) => s.tags.filter((t) => tagIds?.includes(t.id))));

// Every hotkey in use and what it does, for conflict checks when assigning one.
export function useHotkeyOwners(): HotkeyOwner[] {
  const sounds = useLibrary((s) => s.sounds);
  const settings = useLibrary((s) => s.settings);

  return useMemo(() => {
    const owners: HotkeyOwner[] = sounds.flatMap((sound) =>
      sound.hotkey
        ? [{ id: `sound:${sound.id}`, label: sound.name, hotkey: sound.hotkey }]
        : [],
    );
    if (settings) {
      owners.push(
        { id: "stop", label: "Stop all", hotkey: settings.stopHotkey },
        {
          id: "overlay",
          label: "Show/hide overlay",
          hotkey: settings.controllerToggleHotkey,
        },
      );
    }
    return owners;
  }, [sounds, settings]);
}

export const useOverlayBoard = () =>
  useLibrary((s) =>
    s.boards.find((b) => b.id === s.settings?.controllerBoardId),
  );

// #endregion
