// The overlay window ignores the mouse by default, so clicks reach the app
// underneath. The main process still forwards mouse moves, and this module
// turns click-through off whenever the cursor is over something solid.

const SOLID_SELECTOR =
  "button, a, input, select, textarea, [data-overlay-solid], .titlebar, .grabber, .resize-grip";

// Backgrounds fainter than this read as empty space, so they let clicks through.
const MIN_VISIBLE_ALPHA = 0.05;

function hasVisibleBackground(style: CSSStyleDeclaration) {
  if (style.backgroundImage !== "none") return true;

  // Computed colors come back as rgb(r, g, b) or rgba(r, g, b, a).
  const match = style.backgroundColor.match(/rgba?\(([^)]+)\)/);
  if (!match) return false;
  const alpha = Number(match[1].split(/[,/ ]+/).filter(Boolean)[3] ?? 1);
  return alpha > MIN_VISIBLE_ALPHA;
}

/** True if the element, or a parent below the page root, should catch clicks. */
export function isSolid(target: Element | null): boolean {
  for (let el = target; el; el = el.parentElement) {
    if (el.id === "root" || el.classList.contains("backdrop")) return false;
    if (el === document.body || el === document.documentElement) return false;

    if (el.matches(SOLID_SELECTOR)) return true;

    const style = getComputedStyle(el);
    if (style.cursor === "pointer" || hasVisibleBackground(style)) return true;
  }
  return false;
}

export function trackClickThrough() {
  let passThrough = true; // Matches the window's initial state.

  const set = (next: boolean) => {
    if (next === passThrough) return;
    passThrough = next;
    void window.electronAPI.setControllerClickThrough(next);
  };

  const onMove = (e: MouseEvent) => {
    // Mid-drag (panning, sliders) keep catching the mouse until it's released.
    if (e.buttons !== 0 && !passThrough) return;
    set(!isSolid(document.elementFromPoint(e.clientX, e.clientY)));
  };

  document.addEventListener("mousemove", onMove);
  document.documentElement.addEventListener("mouseleave", () => set(true));
}

/**
 * Pressing a `.grabber` handle moves the whole window, and a `.resize-grip`
 * (bottom-right, or bottom-left with `.left`) resizes it, until the press
 * ends. Double-clicking a grip resets the size.
 */
export function trackWindowDrag() {
  document.addEventListener("dblclick", (e) => {
    if ((e.target as Element).closest(".resize-grip")) {
      void window.electronAPI.resetControllerSize();
    }
  });

  document.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const target = e.target as Element;
    const handle = target.closest(".grabber, .resize-grip");
    if (!(handle instanceof HTMLElement)) return;

    e.preventDefault();
    // Capture keeps pointerup coming even if the cursor outruns the window.
    handle.setPointerCapture(e.pointerId);
    const mode = !handle.classList.contains("resize-grip")
      ? "move"
      : handle.classList.contains("left")
        ? "resize-left"
        : "resize";
    void window.electronAPI.startControllerDrag(mode);

    const stop = () => {
      handle.removeEventListener("pointerup", stop);
      handle.removeEventListener("pointercancel", stop);
      handle.removeEventListener("lostpointercapture", stop);
      void window.electronAPI.stopControllerDrag();
    };
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
    handle.addEventListener("lostpointercapture", stop);
  });
}
