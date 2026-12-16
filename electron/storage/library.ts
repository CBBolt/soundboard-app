import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

import type {
  Board,
  BoardPatch,
  Library,
  NewBoard,
  NewTag,
  Sound,
  SoundPatch,
  Tag,
  TagPatch,
} from "../../src/shared/types.js";
import { pick, readJson, writeJsonAtomic } from "./jsonFile.js";

const LIBRARY_VERSION = 1;

const SOUND_FIELDS = [
  "name",
  "originalName",
  "url",
  "duration",
  "tagIds",
  "icon",
  "color",
  "startTime",
  "endTime",
  "gain",
  "fadeIn",
  "fadeOut",
  "hotkey",
] as const satisfies readonly (keyof Sound)[];

const BOARD_FIELDS = ["name", "layout", "sounds"] as const;
const TAG_FIELDS = ["name", "color"] as const;

type SoundSource = { path: string; move?: boolean } | { data: ArrayBuffer };

type Listener = (library: Library) => void;

// Sounds, boards and tags, kept in memory and persisted to one JSON file so a
// change that touches several of them (e.g. deleting a tag) is written at once.
export class LibraryStore {
  private data: Library;
  private lastId = 0;
  private listeners = new Set<Listener>();

  constructor(
    private file: string,
    private soundsDir: string,
  ) {
    fs.mkdirSync(soundsDir, { recursive: true });

    const raw = readJson<Partial<Library> | null>(file, null);
    this.data = normalize(raw ?? migrateLegacyFiles(path.dirname(file)));

    for (const item of [
      ...this.data.sounds,
      ...this.data.boards,
      ...this.data.tags,
    ]) {
      this.lastId = Math.max(this.lastId, item.id);
    }

    if (!raw) this.persist();
  }

  get(): Library {
    return this.data;
  }

  onChange(listener: Listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // #region Sounds

  getSoundFile(id: number): string | null {
    const sound = this.data.sounds.find((s) => s.id === id);
    return sound ? path.join(this.soundsDir, sound.fileName) : null;
  }

  // Copies (or moves) an audio file into the library folder and adds a sound for it.
  importSound(
    source: SoundSource,
    fileName: string,
    fields: Omit<SoundPatch, "id">,
  ): Sound {
    const ext = path.extname(fileName);
    const base = path.basename(fileName, ext);
    const storedName = `${base}-${randomUUID().slice(0, 8)}${ext}`;
    const destination = path.join(this.soundsDir, storedName);

    if ("data" in source) {
      fs.writeFileSync(destination, Buffer.from(source.data));
    } else {
      fs.copyFileSync(source.path, destination);
      if (source.move) fs.rmSync(source.path, { force: true });
    }

    const sound: Sound = {
      name: base,
      ...pick(fields, SOUND_FIELDS),
      id: this.nextId(),
      fileName: storedName,
    };

    this.data.sounds.push(sound);
    this.commit();
    return sound;
  }

  updateSound(patch: SoundPatch): Sound {
    const sound = this.find(this.data.sounds, patch.id, "Sound");
    Object.assign(sound, pick(patch, SOUND_FIELDS));

    // Clearing a field (e.g. removing a hotkey or icon) arrives as an explicit
    // undefined, which pick() skips.
    for (const key of SOUND_FIELDS) {
      if (key in patch && patch[key] === undefined && key !== "name") {
        delete sound[key];
      }
    }

    this.commit();
    return sound;
  }

  // Deletes the sound and its file, and empties the board slots that used it.
  deleteSound(id: number) {
    const sound = this.data.sounds.find((s) => s.id === id);
    if (!sound) return;

    fs.rmSync(path.join(this.soundsDir, sound.fileName), { force: true });

    this.data.sounds = this.data.sounds.filter((s) => s.id !== id);
    for (const board of this.data.boards) {
      board.sounds = board.sounds.map((s) => (s === id ? 0 : s));
    }

    this.commit();
  }

  // #endregion

  // #region Boards

  addBoard(fields: NewBoard): Board {
    const board: Board = {
      name: "New Board",
      layout: "BOARD",
      sounds: [],
      ...pick(fields, BOARD_FIELDS),
      id: this.nextId(),
    };

    this.data.boards.push(board);
    this.commit();
    return board;
  }

  updateBoard(patch: BoardPatch): Board {
    const board = this.find(this.data.boards, patch.id, "Board");
    Object.assign(board, pick(patch, BOARD_FIELDS));
    this.commit();
    return board;
  }

  deleteBoard(id: number) {
    this.data.boards = this.data.boards.filter((b) => b.id !== id);
    this.commit();
  }

  // #endregion

  // #region Tags

  addTag(fields: NewTag): Tag {
    const tag: Tag = { ...pick(fields, TAG_FIELDS), id: this.nextId() } as Tag;
    this.data.tags.push(tag);
    this.commit();
    return tag;
  }

  updateTag(patch: TagPatch): Tag {
    const tag = this.find(this.data.tags, patch.id, "Tag");
    Object.assign(tag, pick(patch, TAG_FIELDS));
    this.commit();
    return tag;
  }

  // Deletes the tag and removes it from every sound.
  deleteTag(id: number) {
    this.data.tags = this.data.tags.filter((t) => t.id !== id);
    for (const sound of this.data.sounds) {
      if (sound.tagIds) sound.tagIds = sound.tagIds.filter((t) => t !== id);
    }
    this.commit();
  }

  // #endregion

  private find<T extends { id: number }>(items: T[], id: number, kind: string) {
    const item = items.find((i) => i.id === id);
    if (!item) throw new Error(`${kind} ${id} not found`);
    return item;
  }

  // Unique and increasing, even for several items created in the same millisecond.
  private nextId() {
    this.lastId = Math.max(Date.now(), this.lastId + 1);
    return this.lastId;
  }

  private persist() {
    writeJsonAtomic(this.file, { version: LIBRARY_VERSION, ...this.data });
  }

  private commit() {
    this.persist();
    for (const listener of this.listeners) listener(this.data);
  }
}

// #region Loading

type LegacySound = Sound & { tags?: { id: number }[] };

// Drops malformed entries and references to things that no longer exist.
function normalize(raw: Partial<Library>): Library {
  const tags = (Array.isArray(raw.tags) ? raw.tags : []).filter(
    (t): t is Tag => typeof t?.id === "number" && typeof t.name === "string",
  );
  const tagIds = new Set(tags.map((t) => t.id));

  const sounds = (Array.isArray(raw.sounds) ? raw.sounds : [])
    .filter(
      (s): s is LegacySound =>
        typeof s?.id === "number" && typeof s.fileName === "string",
    )
    .map((s) => {
      // v0 stored full tag copies on each sound; v1 stores tag ids.
      const ids = s.tagIds ?? s.tags?.map((t) => t.id) ?? [];
      const sound: Sound = {
        ...pick(s, SOUND_FIELDS),
        id: s.id,
        name: s.name ?? s.fileName,
        fileName: s.fileName,
        tagIds: ids.filter((id) => tagIds.has(id)),
      };
      return sound;
    });
  const soundIds = new Set(sounds.map((s) => s.id));

  const boards = (Array.isArray(raw.boards) ? raw.boards : [])
    .filter((b): b is Board => typeof b?.id === "number")
    .map((b) => ({
      id: b.id,
      name: b.name ?? "Board",
      layout: b.layout ?? "BOARD",
      sounds: (Array.isArray(b.sounds) ? b.sounds : []).map((s) =>
        soundIds.has(s) ? s : 0,
      ),
    }));

  return { sounds, boards, tags };
}

// Before library.json, sounds, boards and tags each had their own file.
// Read them once, then rename them so they are not imported again.
function migrateLegacyFiles(dir: string): Partial<Library> {
  const legacy: Partial<Library> = {};

  for (const key of ["sounds", "boards", "tags"] as const) {
    const file = path.join(dir, `${key}.json`);
    if (!fs.existsSync(file)) continue;

    legacy[key] = readJson(file, []);
    fs.renameSync(file, `${file}.migrated`);
  }

  return legacy;
}

// #endregion
