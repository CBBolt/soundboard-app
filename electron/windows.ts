import { app, BrowserWindow, screen, type Rectangle } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { ControllerDragMode } from "../src/shared/types.js";
import { readJson, writeJsonAtomic } from "./storage/jsonFile.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const devServerUrl = process.env.VITE_DEV_SERVER_URL;
const icon = path.join(app.getAppPath(), "assets", "icon.png");

const webPreferences = {
  preload: path.join(__dirname, "preload.cjs"),
  contextIsolation: true,
  nodeIntegration: false,
};

function load(win: BrowserWindow, page: "index.html" | "controller.html") {
  if (devServerUrl) {
    win.loadURL(new URL(page, devServerUrl).href);
    // Detached for the overlay: docked, the panel would take most of its small window.
    win.webContents.openDevTools(
      page === "controller.html" ? { mode: "detach" } : undefined,
    );
  } else {
    win.loadFile(path.join(app.getAppPath(), "dist", "renderer", page));
  }
}

export function createMainWindow() {
  const win = new BrowserWindow({
    width: 1000,
    height: 700,
    // Below this the layout can't fit its controls (see the narrow styles).
    minWidth: 520,
    minHeight: 420,
    icon,
    webPreferences,
  });

  load(win, "index.html");
  return win;
}

const DEFAULT_CONTROLLER_SIZE = { width: 600, height: 400 };
const MIN_CONTROLLER_SIZE = { width: 120, height: 150 };

/** Saved bounds are used only if a connected monitor still shows the window's title area. */
function isOnScreen(bounds: Rectangle) {
  const grabArea = {
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: 40,
  };
  const { workArea } = screen.getDisplayMatching(grabArea);

  const overlapX =
    Math.min(grabArea.x + grabArea.width, workArea.x + workArea.width) -
    Math.max(grabArea.x, workArea.x);
  const overlapY =
    Math.min(grabArea.y + grabArea.height, workArea.y + workArea.height) -
    Math.max(grabArea.y, workArea.y);

  return overlapX >= 50 && overlapY >= 20;
}

/**
 * The always-on-top overlay for triggering sounds over other apps (windowed or
 * borderless fullscreen; exclusive fullscreen can't be drawn over).
 *
 * - It never takes focus, so clicking a sound doesn't pull keyboard input away
 *   from the game underneath.
 * - Clicks pass through to the app below except where the page reports
 *   something solid under the cursor (see setClickThrough).
 * - Its position and size are remembered between runs.
 */
export class ControllerWindow {
  private win: BrowserWindow | null = null;
  private visible = false;
  private saveTimer: NodeJS.Timeout | undefined;
  private dragTimer: NodeJS.Timeout | undefined;
  // The size set by the user (resize grip). Windows rounds sizes at display
  // scaling like 125%, so the real size can be a few pixels off; saving that
  // instead would grow the window a little on every launch.
  private intendedSize = DEFAULT_CONTROLLER_SIZE;

  constructor(
    private boundsFile: string,
    private onVisibilityChange: (visible: boolean) => void,
  ) {
    this.create();
  }

  setVisible(visible: boolean) {
    if (!this.win || this.win.isDestroyed()) this.create();

    this.visible = visible;
    if (visible) {
      this.win!.showInactive();
    } else {
      this.stopDrag();
      this.win!.hide();
    }

    this.onVisibilityChange(visible);
  }

  toggle() {
    this.setVisible(!this.visible);
  }

  /** Called by the overlay page as the cursor moves between solid and empty areas. */
  // Sends a push event to the overlay page, if the overlay exists.
  send(channel: string, payload?: unknown) {
    if (this.win && !this.win.isDestroyed()) {
      this.win.webContents.send(channel, payload);
    }
  }

  setClickThrough(passThrough: boolean) {
    // forward: the page keeps receiving mouse moves, so it can tell us when to stop.
    this.win?.setIgnoreMouseEvents(passThrough, { forward: true });
  }

  /**
   * Moves ("move") or resizes from the bottom-right ("resize") or bottom-left
   * ("resize-left") corner the window with the cursor until stopDrag (the
   * handle is released).
   */
  startDrag(mode: ControllerDragMode) {
    const win = this.win;
    if (!win || win.isDestroyed()) return;
    this.stopDrag();

    const start = screen.getCursorScreenPoint();
    const { x, y, width: startWidth } = win.getBounds();
    const startSize = this.intendedSize;

    // Native drag regions and resize borders don't work on a window that can't
    // take focus, so the window follows the cursor instead. The size is always
    // passed explicitly: feeding back getBounds() would let display-scaling
    // rounding grow it.
    this.dragTimer = setInterval(() => {
      if (win.isDestroyed()) return this.stopDrag();
      const cursor = screen.getCursorScreenPoint();
      const dx = cursor.x - start.x;
      const dy = cursor.y - start.y;

      if (mode === "move") {
        win.setBounds({ x: x + dx, y: y + dy, ...this.intendedSize });
      } else if (mode === "resize-left") {
        // Grows to the left: the right edge stays put.
        const width = Math.max(MIN_CONTROLLER_SIZE.width, startSize.width - dx);
        this.intendedSize = {
          width,
          height: Math.max(MIN_CONTROLLER_SIZE.height, startSize.height + dy),
        };
        win.setBounds({
          // The real start width, so display-scaling rounding can't nudge
          // the right edge.
          x: x + startWidth - width,
          y,
          ...this.intendedSize,
        });
      } else {
        this.intendedSize = {
          width: Math.max(MIN_CONTROLLER_SIZE.width, startSize.width + dx),
          height: Math.max(MIN_CONTROLLER_SIZE.height, startSize.height + dy),
        };
        win.setBounds({ x, y, ...this.intendedSize });
      }
    }, 1000 / 60);
  }

  resetSize() {
    const win = this.win;
    if (!win || win.isDestroyed()) return;
    this.intendedSize = DEFAULT_CONTROLLER_SIZE;
    const { x, y } = win.getBounds();
    win.setBounds({ x, y, ...this.intendedSize });
    this.saveBoundsSoon();
  }

  stopDrag() {
    if (!this.dragTimer) return;
    clearInterval(this.dragTimer);
    this.dragTimer = undefined;
    this.saveBoundsSoon();
  }

  private loadBounds(): Partial<Rectangle> {
    const saved = readJson<Rectangle | null>(this.boundsFile, null);
    const valid =
      saved &&
      [saved.x, saved.y, saved.width, saved.height].every(Number.isFinite) &&
      isOnScreen(saved);

    const bounds = valid ? saved : DEFAULT_CONTROLLER_SIZE;
    this.intendedSize = { width: bounds.width, height: bounds.height };
    return bounds;
  }

  private saveBoundsSoon() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      if (this.win && !this.win.isDestroyed()) {
        const { x, y } = this.win.getBounds();
        writeJsonAtomic(this.boundsFile, { x, y, ...this.intendedSize });
      }
    }, 500);
  }

  private create() {
    const win = new BrowserWindow({
      ...this.loadBounds(),
      // Resized by its own corner grip (see startDrag), not native borders.
      resizable: false,
      show: false,
      frame: false,
      transparent: true,
      focusable: false,
      skipTaskbar: true,
      minimizable: false,
      maximizable: false,
      icon,
      webPreferences,
    });
    this.win = win;

    // "screen-saver" sits above other always-on-top windows, including most
    // borderless fullscreen games.
    win.setAlwaysOnTop(true, "screen-saver");
    win.setIgnoreMouseEvents(true, { forward: true });

    win.on("move", () => this.saveBoundsSoon());

    win.on("closed", () => {
      if (this.win === win) this.win = null;
      if (this.visible) {
        this.visible = false;
        this.onVisibilityChange(false);
      }
    });

    load(win, "controller.html");
  }
}
