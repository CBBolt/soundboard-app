// Hotkeys are stored as lower-cased key names plus modifier flags, and the main
// process registers them as system-wide shortcuts (see electron/hotkeys.ts).

// #region Recording

// KeyboardEvent.code → stored key name, for keys that aren't letters, digits,
// F-keys or numpad keys. Using the physical key (code) rather than the typed
// character (key) means Shift+1 records as "Shift + 1", not "!".
const CODE_KEYS: Record<string, string> = {
  Minus: "-",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Comma: ",",
  Period: ".",
  Slash: "/",
  Backquote: "`",
  Space: " ",
  Escape: "escape",
  Enter: "enter",
  NumpadEnter: "enter",
  Tab: "tab",
  Backspace: "backspace",
  Delete: "delete",
  Insert: "insert",
  Home: "home",
  End: "end",
  PageUp: "pageup",
  PageDown: "pagedown",
  ArrowUp: "arrowup",
  ArrowDown: "arrowdown",
  ArrowLeft: "arrowleft",
  ArrowRight: "arrowright",
  NumpadAdd: "numadd",
  NumpadSubtract: "numsub",
  NumpadMultiply: "nummult",
  NumpadDivide: "numdiv",
  NumpadDecimal: "numdec",
};

/** The key a keydown event pressed, or null for modifiers and unsupported keys. */
export function keyFromEvent(e: KeyboardEvent): string | null {
  const { code } = e;
  if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase();
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  if (/^Numpad[0-9]$/.test(code)) return `num${code.slice(6)}`;
  if (/^F([1-9]|1[0-9]|2[0-4])$/.test(code)) return code.toLowerCase();
  return CODE_KEYS[code] ?? null;
}

export function hotkeyFromEvent(e: KeyboardEvent): Hotkey | null {
  const key = keyFromEvent(e);
  if (!key) return null;
  return {
    key,
    ctrl: e.ctrlKey,
    shift: e.shiftKey,
    alt: e.altKey,
    meta: e.metaKey,
  };
}

// #endregion

// #region Comparing and checking

// Older saves used other names for a few keys.
const KEY_ALIASES: Record<string, string> = { esc: "escape" };

const normalizeKey = (key: string) => {
  const lower = key.toLowerCase();
  return KEY_ALIASES[lower] ?? lower;
};

export function hotkeysEqual(a: Hotkey, b: Hotkey) {
  return (
    normalizeKey(a.key) === normalizeKey(b.key) &&
    !!a.ctrl === !!b.ctrl &&
    !!a.shift === !!b.shift &&
    !!a.alt === !!b.alt &&
    !!a.meta === !!b.meta
  );
}

const isStandaloneKey = (key: string) =>
  /^f\d+$/.test(key) || key.startsWith("num");

const isPrintableKey = (key: string) => key.length === 1;

/**
 * Why a hotkey can't be used, or null if it can. Hotkeys work in every app,
 * so a combo that's also ordinary typing would fire while typing elsewhere.
 */
export function hotkeyProblem(h: Hotkey): string | null {
  const key = normalizeKey(h.key);
  if (isStandaloneKey(key)) return null;

  const strong = h.ctrl || h.alt || h.meta; // Shift alone still types text
  if (isPrintableKey(key) && !strong) {
    return "Add Ctrl, Alt or Win: this combo is normal typing, so it would fire in every app.";
  }
  if (!strong && !h.shift) {
    return "Add a modifier key (Ctrl, Alt, Shift or Win): on its own this key would fire in every app.";
  }
  return null;
}

/** Something a hotkey is assigned to, for conflict checks. */
export type HotkeyOwner = { id: string; label: string; hotkey: Hotkey };

/** The owner already using this hotkey, ignoring the one being edited. */
export function findConflict(
  h: Hotkey,
  owners: HotkeyOwner[],
  editingId: string,
): HotkeyOwner | undefined {
  return owners.find((o) => o.id !== editingId && hotkeysEqual(o.hotkey, h));
}

// #endregion

// #region Display

const KEY_LABELS: Record<string, string> = {
  " ": "Space",
  escape: "Esc",
  enter: "Enter",
  tab: "Tab",
  backspace: "Backspace",
  delete: "Del",
  insert: "Ins",
  home: "Home",
  end: "End",
  pageup: "PgUp",
  pagedown: "PgDn",
  arrowup: "↑",
  arrowdown: "↓",
  arrowleft: "←",
  arrowright: "→",
  numadd: "Num +",
  numsub: "Num −",
  nummult: "Num ×",
  numdiv: "Num ÷",
  numdec: "Num .",
};

function keyLabel(key: string) {
  const k = normalizeKey(key);
  if (KEY_LABELS[k]) return KEY_LABELS[k];
  if (/^num\d$/.test(k)) return `Num ${k.slice(3)}`;
  return k.toUpperCase();
}

/** The keys of a hotkey as labels, modifiers first: ["Ctrl", "Shift", "A"]. */
export function formatHotkeyParts(h?: Hotkey, compact = false) {
  if (!h) return [];

  const parts: string[] = [];
  if (h.ctrl) parts.push("Ctrl");
  if (h.shift) parts.push(compact ? "⇧" : "Shift");
  if (h.alt) parts.push("Alt");
  if (h.meta) parts.push("Win");
  parts.push(keyLabel(h.key));
  return parts;
}

export const formatHotkey = (h?: Hotkey) => formatHotkeyParts(h).join(" + ");

// #endregion
