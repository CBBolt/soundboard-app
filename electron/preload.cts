// CommonJS (.cts) because Electron's sandboxed preload scripts cannot be ES modules.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- required form for CommonJS under verbatimModuleSyntax
import electron = require("electron");

import type { ElectronAPI, Unsubscribe } from "../src/shared/types.js";

const { contextBridge, ipcRenderer } = electron;

// Invoke channels are named after the API methods (see electron/ipc.ts).
const invoke =
  <K extends keyof ElectronAPI>(channel: K) =>
  (...args: unknown[]) =>
    ipcRenderer.invoke(channel, ...args);

const subscribe =
  (channel: string) =>
  (callback: (payload: never) => void): Unsubscribe => {
    const listener = (_: unknown, ...args: unknown[]) =>
      callback(args[0] as never);
    ipcRenderer.on(channel, listener);
    return () => ipcRenderer.removeListener(channel, listener);
  };

// Channel names must match Events in electron/ipc.ts. They are repeated here
// because a sandboxed preload can only require "electron".
const api: ElectronAPI = {
  getLibrary: invoke("getLibrary"),
  onLibraryChanged: subscribe("library-changed"),
  getSettings: invoke("getSettings"),
  updateSettings: invoke("updateSettings"),
  onSettingsChanged: subscribe("settings-changed"),

  importSoundFile: invoke("importSoundFile"),
  importRecording: invoke("importRecording"),
  importYoutube: invoke("importYoutube"),
  onYoutubeProgress: subscribe("youtube-progress"),
  updateSound: invoke("updateSound"),
  deleteSound: invoke("deleteSound"),

  addBoard: invoke("addBoard"),
  updateBoard: invoke("updateBoard"),
  deleteBoard: invoke("deleteBoard"),

  addTag: invoke("addTag"),
  updateTag: invoke("updateTag"),
  deleteTag: invoke("deleteTag"),

  playSound: invoke("playSound"),
  stopAll: invoke("stopAll"),
  onPlaySound: subscribe("play-sound"),
  onStopAll: subscribe("stop-all"),
  reportPlayback: invoke("reportPlayback"),
  getPlayback: invoke("getPlayback"),
  onPlaybackChanged: subscribe("playback-changed"),

  setControllerVisible: invoke("setControllerVisible"),
  setControllerClickThrough: invoke("setControllerClickThrough"),
  startControllerDrag: invoke("startControllerDrag"),
  stopControllerDrag: invoke("stopControllerDrag"),
  resetControllerSize: invoke("resetControllerSize"),
  onControllerVisibility: subscribe("controller-visibility"),

  pauseHotkeys: invoke("pauseHotkeys"),
  resumeHotkeys: invoke("resumeHotkeys"),

  openVolumeMixer: invoke("openVolumeMixer"),
};

contextBridge.exposeInMainWorld("electronAPI", api);
