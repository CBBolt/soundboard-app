// URL that streams a library sound from disk (served by electron/soundProtocol.ts).
export const soundUrl = (id: number) => `sound://library/${id}`;

// Loads a library sound into memory, e.g. for waveform editing.
export async function fetchSoundBlob(id: number) {
  const res = await fetch(soundUrl(id));
  if (!res.ok) throw new Error(`Could not load sound ${id} (${res.status})`);
  return res.blob();
}

// Reads a sound's duration in seconds.
export const getSoundDuration = (id: number) =>
  new Promise<number>((resolve, reject) => {
    const audio = new Audio();
    audio.preload = "metadata";

    audio.onerror = () => reject(new Error(`Could not read sound ${id}`));

    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration)) return resolve(audio.duration);

      // WebM files written by MediaRecorder have no duration in their header,
      // so Chromium reports Infinity. Seeking past the end makes it scan the
      // file and report the real duration.
      audio.ondurationchange = () => {
        if (!Number.isFinite(audio.duration)) return;
        audio.ondurationchange = null;
        resolve(audio.duration);
      };
      audio.currentTime = Number.MAX_SAFE_INTEGER;
    };

    audio.src = soundUrl(id);
  });
