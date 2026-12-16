// The searchable list of bundled icons, for the icon picker.
import { icons, metadata } from "@iconify-json/mdi";

export type IconEntry = {
  /** Full Iconify name, e.g. "mdi:emoticon-happy". */
  id: string;
  /** Readable name, e.g. "Emoticon happy". */
  label: string;
  /** The icon's name split into words, e.g. ["emoticon", "happy"]. */
  nameWords: string[];
  /** Every searchable word: name, other names, categories. */
  words: string[];
  categories: string[];
};

export type IconCategory = { name: string; count: number };

const PREFIX = icons.prefix;
const RECENT_KEY = "soundboard.recentIcons";
const RECENT_MAX = 24;

/**
 * The icon set has names but no keywords, so common soundboard words are
 * mapped to names that do exist ("laugh" finds emoticon-lol and friends).
 */
const SYNONYMS: Record<string, string[]> = {
  laugh: ["lol", "happy", "excited"],
  funny: ["lol", "happy", "emoticon"],
  meme: ["emoticon", "lol"],
  happy: ["excited", "lol"],
  cry: ["sad", "frown"],
  sad: ["cry", "frown"],
  angry: ["fire", "devil"],
  rage: ["angry", "fire"],
  mad: ["angry"],
  wow: ["excited", "star"],
  shock: ["excited", "flash"],
  scared: ["ghost", "skull"],
  spooky: ["ghost", "skull", "coffin"],
  dead: ["skull", "coffin"],
  death: ["skull", "coffin"],
  explosion: ["bomb", "fire", "nuke", "flash"],
  explode: ["bomb", "fire", "nuke"],
  boom: ["bomb", "nuke"],
  scream: ["bullhorn", "microphone"],
  yell: ["bullhorn", "microphone"],
  shout: ["bullhorn", "microphone"],
  loud: ["bullhorn", "volume"],
  siren: ["alarm", "bell"],
  win: ["trophy", "crown", "medal"],
  victory: ["trophy", "crown", "medal"],
  fail: ["close", "thumb", "sad"],
  applause: ["clap", "party"],
  cheer: ["clap", "party"],
  celebrate: ["party", "trophy"],
  fart: ["poop", "toilet", "weather-windy"],
  gross: ["poop", "sick"],
  gun: ["pistol", "crosshairs", "target"],
  shoot: ["pistol", "crosshairs", "target"],
  money: ["cash", "currency"],
  song: ["music"],
  sing: ["microphone", "music"],
  instrument: ["guitar", "piano", "trumpet", "saxophone"],
  game: ["controller", "gamepad", "dice"],
  love: ["heart", "kiss"],
  sleep: ["sleep", "power-sleep"],
};

export const iconLabel = (id: string) => {
  const name = id.split(":")[1] ?? id;
  const words = name.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const splitWords = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

let cache: { entries: IconEntry[]; categories: IconCategory[] } | null = null;

/** Built on first use (the picker), not at startup. */
export function getCatalog() {
  if (cache) return cache;

  const aliasesOf = new Map<string, string[]>();
  for (const [alias, { parent }] of Object.entries(icons.aliases ?? {})) {
    aliasesOf.set(parent, [...(aliasesOf.get(parent) ?? []), alias]);
  }

  const categoriesOf = new Map<string, string[]>();
  const categories: IconCategory[] = [];
  for (const [category, names] of Object.entries(metadata.categories ?? {})) {
    categories.push({ name: category, count: names.length });
    for (const name of names) {
      categoriesOf.set(name, [...(categoriesOf.get(name) ?? []), category]);
    }
  }

  const entries = Object.entries(icons.icons)
    .filter(([, data]) => !data.hidden)
    .map(([name]) => {
      const cats = categoriesOf.get(name) ?? [];
      const nameWords = splitWords(name);
      const otherWords = [...(aliasesOf.get(name) ?? []), ...cats].flatMap(
        splitWords,
      );
      return {
        id: `${PREFIX}:${name}`,
        label: iconLabel(name),
        nameWords,
        words: [...new Set([...nameWords, ...otherWords])],
        categories: cats,
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  categories.sort((a, b) => a.name.localeCompare(b.name));
  cache = { entries, categories };
  return cache;
}

// A search word matches a word that starts with it ("cat" finds cat, not
// application). Longer words may also match inside a word ("horn" finds
// bullhorn). Synonyms count too.
function termsFor(word: string) {
  return [word, ...(SYNONYMS[word] ?? [])].map((t) => splitWords(t));
}

function matchesTerm(words: string[], term: string[]) {
  // A dashed synonym like "weather-windy" must match all of its words.
  return term.every((part) =>
    words.some(
      (w) => w.startsWith(part) || (part.length >= 4 && w.includes(part)),
    ),
  );
}

/**
 * Icons matching every word of the query, best matches first: the icon's
 * own name matches as typed, then it matches a synonym or other name.
 */
export function searchIcons(entries: IconEntry[], query: string) {
  const queryWords = splitWords(query);
  if (queryWords.length === 0) return entries;

  const terms = queryWords.map(termsFor);
  const rank = (e: IconEntry) => {
    // 0: name starts with the first word; 1: name has every word as typed.
    if (e.nameWords[0]?.startsWith(queryWords[0])) return 0;
    if (queryWords.every((w) => matchesTerm(e.nameWords, [w]))) return 1;
    return 2;
  };

  return entries
    .filter((e) =>
      terms.every((options) => options.some((t) => matchesTerm(e.words, t))),
    )
    .map((e) => ({ e, r: rank(e) }))
    .sort((a, b) => a.r - b.r)
    .map(({ e }) => e);
}

// ---------- Recently used icons (kept in this window's local storage) ----------

export function getRecentIcons(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function addRecentIcon(id: string) {
  const list = [id, ...getRecentIcons().filter((x) => x !== id)];
  localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, RECENT_MAX)));
}
