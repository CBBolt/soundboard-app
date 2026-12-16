import { protocol } from "electron";
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";

// Sounds are served as sound://library/<id>, so <audio> elements and fetch()
// can stream them straight from disk instead of copying them over IPC.
const SCHEME = "sound";

const MIME_TYPES: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".opus": "audio/ogg",
  ".flac": "audio/flac",
  ".m4a": "audio/mp4",
  ".webm": "audio/webm",
};

// Must run before the app is ready.
export function registerSoundScheme() {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: SCHEME,
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        corsEnabled: true,
        stream: true,
      },
    },
  ]);
}

export function handleSoundProtocol(
  resolveFile: (id: number) => string | null,
) {
  protocol.handle(SCHEME, (request) => {
    const id = Number(new URL(request.url).pathname.slice(1));
    const file = Number.isInteger(id) ? resolveFile(id) : null;

    if (!file || !fs.existsSync(file)) {
      return new Response("Sound not found", { status: 404 });
    }

    return serveFile(file, request.headers.get("range"));
  });
}

// Supports HTTP range requests; <audio> uses them to seek (e.g. to a clip's start time).
function serveFile(file: string, range: string | null): Response {
  const size = fs.statSync(file).size;
  const headers: Record<string, string> = {
    "Content-Type":
      MIME_TYPES[path.extname(file).toLowerCase()] ??
      "application/octet-stream",
    "Accept-Ranges": "bytes",
    "Access-Control-Allow-Origin": "*",
  };

  const match = range ? /^bytes=(\d*)-(\d*)$/.exec(range) : null;

  if (!match || (!match[1] && !match[2])) {
    headers["Content-Length"] = String(size);
    return new Response(stream(file), { status: 200, headers });
  }

  // "bytes=500-" (from 500), "bytes=500-999", or "bytes=-500" (last 500)
  const start = match[1]
    ? Number(match[1])
    : Math.max(0, size - Number(match[2]));
  const end = Math.min(
    match[1] && match[2] ? Number(match[2]) : size - 1,
    size - 1,
  );

  if (start > end) {
    headers["Content-Range"] = `bytes */${size}`;
    return new Response(null, { status: 416, headers });
  }

  headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
  headers["Content-Length"] = String(end - start + 1);
  return new Response(stream(file, start, end), { status: 206, headers });
}

function stream(file: string, start?: number, end?: number) {
  return Readable.toWeb(
    fs.createReadStream(file, { start, end }),
  ) as unknown as ReadableStream;
}
