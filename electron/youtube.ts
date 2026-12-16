import { app } from "electron";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// yt-dlp is copied from the app's resources into the user data folder so it
// can update itself; an outdated yt-dlp stops working when YouTube changes.
export class YtDlp {
  private readonly exe: string;

  constructor(binDir: string) {
    this.exe = path.join(binDir, "yt-dlp.exe");

    if (!fs.existsSync(this.exe)) {
      const bundled = app.isPackaged
        ? path.join(process.resourcesPath, "yt-dlp", "yt-dlp.exe")
        : path.join(app.getAppPath(), "resources", "yt-dlp", "yt-dlp.exe");

      fs.mkdirSync(binDir, { recursive: true });
      fs.copyFileSync(bundled, this.exe);
    }
  }

  // Runs in the background; failure (e.g. offline) just keeps the current version.
  selfUpdate() {
    run(this.exe, ["-U"])
      .then((out) => console.log("yt-dlp:", out.trim().split("\n").pop()))
      .catch((err) => console.warn("yt-dlp update failed:", err.message));
  }

  async getTitle(url: string): Promise<{ title: string; duration?: number }> {
    const out = await run(this.exe, [
      "--dump-single-json",
      "--no-download",
      "--no-playlist",
      "--no-warnings",
      url,
    ]);
    const json = JSON.parse(out);
    return { title: json.title, duration: json.duration };
  }

  // Downloads the best audio-only stream to a temp folder; returns the file path.
  download(
    url: string,
    onProgress: (percent: number) => void,
  ): Promise<string> {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "soundboard-yt-"));

    return new Promise((resolve, reject) => {
      const proc = spawn(this.exe, [
        "-f",
        "bestaudio",
        "--no-playlist",
        "-o",
        path.join(outDir, "%(id)s.%(ext)s"),
        "--newline",
        "--progress",
        "--progress-template",
        "%(progress._percent_str)s",
        "--print",
        "after_move:filepath",
        url,
      ]);

      let finalPath = "";
      let stderr = "";

      proc.stdout.on("data", (data: Buffer) => {
        for (const line of data.toString().split("\n")) {
          const text = line.trim();
          if (!text) continue;

          if (text.endsWith("%")) {
            const percent = parseFloat(text);
            if (!Number.isNaN(percent)) onProgress(percent);
          } else {
            finalPath = text;
          }
        }
      });

      const fail = (err: Error) => {
        fs.rmSync(outDir, { recursive: true, force: true });
        reject(err);
      };

      proc.stderr.on("data", (data: Buffer) => (stderr += data.toString()));
      proc.on("error", fail);

      proc.on("close", (code) => {
        if (code !== 0) {
          return fail(
            new Error(`yt-dlp failed (${code}): ${lastLine(stderr)}`),
          );
        }
        if (!finalPath || !fs.existsSync(finalPath)) {
          return fail(new Error("yt-dlp finished but the file was not found"));
        }
        onProgress(100);
        resolve(finalPath);
      });
    });
  }
}

function run(exe: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawn(exe, args);
    let stdout = "";
    let stderr = "";

    proc.stdout.on("data", (d: Buffer) => (stdout += d.toString()));
    proc.stderr.on("data", (d: Buffer) => (stderr += d.toString()));
    proc.on("error", reject);
    proc.on("close", (code) =>
      code === 0
        ? resolve(stdout)
        : reject(new Error(`yt-dlp failed (${code}): ${lastLine(stderr)}`)),
    );
  });
}

const lastLine = (text: string) => text.trim().split("\n").pop() ?? "";
