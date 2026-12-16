import { BrowserWindow, dialog, ipcMain, shell } from "electron";
import fs from "node:fs";
import path from "node:path";

import type { ElectronAPI, Playing } from "../src/shared/types.js";
import type { LibraryStore } from "./storage/library.js";
import type { SettingsStore } from "./storage/settings.js";
import type { HotkeyManager } from "./hotkeys.js";
import type { ControllerWindow } from "./windows.js";
import type { YtDlp } from "./youtube.js";

// Push-event channels (main -> renderer). Invoke channels are the ElectronAPI
// method names themselves; see preload.cts.
export const Events = {
  libraryChanged: "library-changed",
  settingsChanged: "settings-changed",
  youtubeProgress: "youtube-progress",
  playSound: "play-sound",
  stopAll: "stop-all",
  playbackChanged: "playback-changed",
  controllerVisibility: "controller-visibility",
} as const;

type Handler<K extends keyof ElectronAPI> = (
  ...args: Parameters<ElectronAPI[K]>
) => Awaited<ReturnType<ElectronAPI[K]>> | ReturnType<ElectronAPI[K]>;

function handle<K extends keyof ElectronAPI>(channel: K, handler: Handler<K>) {
  ipcMain.handle(channel, (_event, ...args) =>
    handler(...(args as Parameters<ElectronAPI[K]>)),
  );
}

export function broadcast(channel: string, payload?: unknown) {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) win.webContents.send(channel, payload);
  }
}

type Deps = {
  mainWindow: BrowserWindow;
  library: LibraryStore;
  settings: SettingsStore;
  hotkeys: HotkeyManager;
  controller: ControllerWindow;
  ytDlp: YtDlp;
};

export function registerIpcHandlers({
  mainWindow,
  library,
  settings,
  hotkeys,
  controller,
  ytDlp,
}: Deps) {
  const toMainWindow = (channel: string, payload?: unknown) => {
    if (!mainWindow.isDestroyed())
      mainWindow.webContents.send(channel, payload);
  };

  // Data
  handle("getLibrary", () => library.get());
  handle("getSettings", () => settings.get());
  handle("updateSettings", (patch) => settings.update(patch));

  // Sounds
  handle("importSoundFile", async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ["openFile"],
      filters: [
        {
          name: "Audio",
          extensions: ["mp3", "wav", "ogg", "opus", "flac", "m4a", "webm"],
        },
      ],
    });
    if (result.canceled || !result.filePaths[0]) return null;

    const file = result.filePaths[0];
    return library.importSound({ path: file }, path.basename(file), {});
  });

  handle("importRecording", (data, { duration, mimeType }) => {
    const ext = mimeType.includes("webm")
      ? ".webm"
      : mimeType.includes("wav")
        ? ".wav"
        : ".ogg";
    return library.importSound({ data }, `recording-${Date.now()}${ext}`, {
      name: "New Recording",
      duration,
    });
  });

  handle("importYoutube", async (url) => {
    const { title, duration } = await ytDlp.getTitle(url);
    const file = await ytDlp.download(url, (percent) =>
      toMainWindow(Events.youtubeProgress, percent),
    );

    try {
      return library.importSound(
        { path: file, move: true },
        path.basename(file),
        { name: title, originalName: title, duration, url },
      );
    } finally {
      fs.rmSync(path.dirname(file), { recursive: true, force: true });
    }
  });

  handle("updateSound", (patch) => library.updateSound(patch));
  handle("deleteSound", (id) => library.deleteSound(id));

  // Boards
  handle("addBoard", (board) => library.addBoard(board));
  handle("updateBoard", (patch) => library.updateBoard(patch));
  handle("deleteBoard", (id) => {
    library.deleteBoard(id);
    if (settings.get().controllerBoardId === id) {
      settings.update({ controllerBoardId: null });
    }
  });

  // Tags
  handle("addTag", (tag) => library.addTag(tag));
  handle("updateTag", (patch) => library.updateTag(patch));
  handle("deleteTag", (id) => library.deleteTag(id));

  // Playback requests are forwarded to the main window, which owns the audio.
  handle("playSound", (id) => toMainWindow(Events.playSound, id));
  handle("stopAll", () => toMainWindow(Events.stopAll));

  // What's playing: reported by the main window, passed on to the overlay.
  // The latest report is kept so an overlay that opens later can catch up.
  let playing: Playing = {};
  handle("reportPlayback", (next) => {
    playing = next;
    controller.send(Events.playbackChanged, next);
  });
  handle("getPlayback", () => playing);

  // Controller overlay
  handle("setControllerVisible", (visible) => controller.setVisible(visible));
  handle("setControllerClickThrough", (passThrough) =>
    controller.setClickThrough(passThrough),
  );
  handle("startControllerDrag", (mode) => controller.startDrag(mode));
  handle("stopControllerDrag", () => controller.stopDrag());
  handle("resetControllerSize", () => controller.resetSize());

  // Hotkeys
  handle("pauseHotkeys", () => hotkeys.pause());
  handle("resumeHotkeys", () => hotkeys.resume());

  // Windows "App volume and device preferences", where per-app devices are chosen
  handle("openVolumeMixer", () =>
    shell.openExternal("ms-settings:apps-volume"),
  );
}
