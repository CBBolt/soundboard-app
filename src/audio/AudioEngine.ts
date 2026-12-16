import { clampVolume } from "../lib/helpers";
import { soundUrl } from "../lib/sound";
import { playbackActions } from "../store/playback";

type PlaybackHooks = {
  onStart?: (audio: HTMLAudioElement) => void;
  onCleanup?: () => void;
};

type PlaybackOptions = {
  duration?: number;
  gain?: number;
  startTime?: number;
  endTime?: number;
  fadeIn?: number;
  fadeOut?: number;
};

class AudioEngine {
  // All playback uses the default audio device on purpose: Windows can then
  // route this app's output per-app (Settings > Sound > Volume mixer).
  // Each playing element maps to the function that stops and releases it.
  private active = new Map<HTMLAudioElement, () => void>();
  // Library sounds that are playing, so the UI can show it and stop one sound.
  private bySound = new Map<number, Set<HTMLAudioElement>>();
  private playCount = 0;

  constructor() {
    this.play = this.play.bind(this);
    this.stopAll = this.stopAll.bind(this);
    this.stopSound = this.stopSound.bind(this);
  }

  // Plays a library sound, streamed from disk via the sound:// protocol.
  play(sound: Sound) {
    let started: HTMLAudioElement | null = null;

    return this.playSource(
      soundUrl(sound.id),
      {
        duration: sound.duration,
        gain: sound.gain,
        startTime: sound.startTime,
        endTime: sound.endTime,
        fadeIn: sound.fadeIn,
        fadeOut: sound.fadeOut,
      },
      {
        onStart: (audio) => {
          started = audio;
          this.track(sound, audio);
        },
        onCleanup: () => {
          if (started) this.untrack(sound.id, started);
        },
      },
    );
  }

  // Plays in-memory audio, e.g. a recording that has not been saved yet.
  playBlob(blob: Blob, options?: PlaybackOptions) {
    const url = URL.createObjectURL(blob);
    return this.playSource(url, options, {
      onCleanup: () => URL.revokeObjectURL(url),
    });
  }

  stop(audio: HTMLAudioElement) {
    this.active.get(audio)?.();
  }

  stopAll() {
    for (const cleanup of [...this.active.values()]) cleanup();
  }

  /** Stops every playing copy of one library sound. */
  stopSound(soundId: number) {
    for (const audio of [...(this.bySound.get(soundId) ?? [])])
      this.stop(audio);
  }

  private track(sound: Sound, audio: HTMLAudioElement) {
    const copies = this.bySound.get(sound.id) ?? new Set();
    copies.add(audio);
    this.bySound.set(sound.id, copies);

    // How long this play lasts, for the progress bar (null when unknown,
    // e.g. a recording whose length the browser can't tell up front).
    const start = sound.startTime ?? 0;
    const end = sound.endTime ?? sound.duration ?? audio.duration;
    const duration = Number.isFinite(end) && end > start ? end - start : null;

    playbackActions.started(sound.id, {
      key: ++this.playCount,
      duration,
      startedAt: Date.now(),
    });
  }

  private untrack(soundId: number, audio: HTMLAudioElement) {
    const copies = this.bySound.get(soundId);
    if (!copies?.delete(audio)) return;
    if (copies.size === 0) {
      this.bySound.delete(soundId);
      playbackActions.stopped(soundId);
    }
  }

  private async playSource(
    src: string,
    options: PlaybackOptions = {},
    { onStart, onCleanup }: PlaybackHooks = {},
  ) {
    const audio = new Audio();
    audio.preload = "auto";
    audio.src = src;

    const controller = new AbortController();
    let cleaned = false;

    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;

      controller.abort();
      this.active.delete(audio);

      audio.pause();
      audio.removeAttribute("src");
      audio.load(); // Releases the stream
      // Callers watching "ended" (e.g. the recorder UI) also hear about early stops.
      audio.dispatchEvent(new Event("ended"));

      onCleanup?.();
    };

    this.active.set(audio, cleanup);
    audio.addEventListener("ended", cleanup);
    audio.addEventListener("error", cleanup);

    audio.currentTime = options.startTime ?? 0;

    const gain = options.gain ?? 1;
    const fadeIn = options.fadeIn ?? 0;

    audio.volume = fadeIn > 0 ? 0 : gain;

    try {
      await audio.play();
    } catch (err) {
      cleanup();
      throw err;
    }

    // Stopped while starting (e.g. Stop all right after Play): nothing to report.
    if (cleaned) return audio;
    onStart?.(audio);

    if (fadeIn > 0) {
      this.fadeAudio(audio, {
        from: 0,
        to: gain,
        duration: fadeIn * 1000,
        signal: controller.signal,
      });
    }

    this.schedulePlayback(audio, options, controller, cleanup);

    return audio;
  }

  private schedulePlayback(
    audio: HTMLAudioElement,
    options: {
      duration?: number;
      startTime?: number;
      endTime?: number;
      fadeOut?: number;
    },
    controller: AbortController,
    cleanup: () => void,
  ) {
    const duration = options.duration;

    if (!duration) {
      return;
    }

    const startTime = options.startTime ?? 0;

    const endTime = options.endTime ?? duration;

    const playbackDuration = Math.max(0, endTime - startTime);

    const fadeOut = options.fadeOut ?? 0;

    // No fade, just stop at the end
    if (fadeOut <= 0) {
      window.setTimeout(cleanup, playbackDuration * 1000);
      return;
    }

    const fadeStart = Math.max(0, playbackDuration - fadeOut) * 1000;

    window.setTimeout(() => {
      this.fadeAudio(audio, {
        from: audio.volume,
        to: 0,
        duration: fadeOut * 1000,
        signal: controller.signal,
      }).then(cleanup);
    }, fadeStart);

    // Safety stop in case fade timing is interrupted
    window.setTimeout(cleanup, playbackDuration * 1000 + 100);
  }

  private fadeAudio(
    audio: HTMLAudioElement,
    {
      from,
      to,
      duration,
      signal,
    }: {
      from: number;
      to: number;
      duration: number;
      signal?: AbortSignal;
    },
  ) {
    const start = performance.now();

    return new Promise<void>((resolve) => {
      const tick = (now: number) => {
        if (signal?.aborted) return resolve();

        const t = Math.min(1, (now - start) / duration);
        const value = from + (to - from) * t;

        audio.volume = clampVolume(value);

        if (t < 1) {
          requestAnimationFrame(tick);
        } else {
          resolve();
        }
      };

      requestAnimationFrame(tick);
    });
  }
}

export const audioEngine = new AudioEngine();
