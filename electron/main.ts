import { app, globalShortcut, Menu } from "electron";
import path from "node:path";

import { LibraryStore } from "./storage/library.js";
import { SettingsStore } from "./storage/settings.js";
import { HotkeyManager } from "./hotkeys.js";
import { ControllerWindow, createMainWindow } from "./windows.js";
import { handleSoundProtocol, registerSoundScheme } from "./soundProtocol.js";
import { YtDlp } from "./youtube.js";
import { broadcast, Events, registerIpcHandlers } from "./ipc.js";

// Only one instance: a second one would fight the first over global hotkeys,
// the data files and the browser cache. It hands off to the first and exits.
if (!app.requestSingleInstanceLock()) {
  process.exit(0); // Synchronous: nothing below runs, so no files are touched
}

// Identifies the app to Windows (taskbar grouping and the name shown in the
// Volume Mixer). Must match build.appId in package.json.
app.setAppUserModelId("com.soundboard.app");

registerSoundScheme();

const userData = app.getPath("userData");
const library = new LibraryStore(
  path.join(userData, "library.json"),
  path.join(userData, "sounds"),
);
const settings = new SettingsStore(path.join(userData, "settings.json"));

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  handleSoundProtocol((id) => library.getSoundFile(id));

  const mainWindow = createMainWindow();
  mainWindow.on("closed", () => app.quit());

  // Launching the app again brings the running window forward.
  app.on("second-instance", () => {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  const controller = new ControllerWindow(
    path.join(userData, "controller-window.json"),
    (visible) => broadcast(Events.controllerVisibility, visible),
  );

  const hotkeys = new HotkeyManager({
    playSound: (id) => mainWindow.webContents.send(Events.playSound, id),
    stopAll: () => mainWindow.webContents.send(Events.stopAll),
    toggleController: () => controller.toggle(),
  });

  // Every change is pushed to all windows and re-applied to the hotkeys.
  const syncHotkeys = () => hotkeys.sync(library.get(), settings.get());
  library.onChange((lib) => {
    broadcast(Events.libraryChanged, lib);
    syncHotkeys();
  });
  settings.onChange((s) => {
    broadcast(Events.settingsChanged, s);
    syncHotkeys();
  });
  syncHotkeys();

  const ytDlp = new YtDlp(path.join(userData, "bin"));
  ytDlp.selfUpdate();

  registerIpcHandlers({
    mainWindow,
    library,
    settings,
    hotkeys,
    controller,
    ytDlp,
  });
});

app.on("will-quit", () => globalShortcut.unregisterAll());
app.on("window-all-closed", () => app.quit());
