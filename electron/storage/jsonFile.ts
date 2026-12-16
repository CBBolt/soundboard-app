import fs from "node:fs";
import path from "node:path";

// Reads a JSON file. A missing file yields `fallback`. A file that cannot be
// parsed is moved aside (never silently overwritten) and also yields `fallback`.
export function readJson<T>(file: string, fallback: T): T {
  let text: string;

  try {
    text = fs.readFileSync(file, "utf-8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw err;
  }

  try {
    return JSON.parse(text) as T;
  } catch (err) {
    const backup = `${file}.corrupt-${Date.now()}`;
    fs.renameSync(file, backup);
    console.error(
      `${path.basename(file)} could not be parsed and was moved to ${backup}`,
      err,
    );
    return fallback;
  }
}

// Writes to a temporary file first, then renames it over the target, so a crash
// mid-write leaves the previous file intact instead of a truncated one.
export function writeJsonAtomic(file: string, data: unknown) {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
}

// Copies only the listed keys that are present on `source`.
export function pick<T extends object, K extends keyof T>(
  source: T,
  keys: readonly K[],
): Partial<Pick<T, K>> {
  const result: Partial<Pick<T, K>> = {};
  for (const key of keys) {
    if (source[key] !== undefined) result[key] = source[key];
  }
  return result;
}
