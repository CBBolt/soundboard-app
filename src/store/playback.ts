import { useState } from "react";
import { create } from "zustand";

import type { NowPlaying, Playing } from "../shared/types";

export type { NowPlaying };

type PlaybackState = {
  playing: Playing;
};

// What's playing. In the main window the audio engine writes it; in the
// overlay it mirrors what the main window reports (see syncPlayback*).
export const usePlayback = create<PlaybackState>(() => ({ playing: {} }));

export const playbackActions = {
  started(soundId: number, entry: NowPlaying) {
    usePlayback.setState((s) => ({
      playing: { ...s.playing, [soundId]: entry },
    }));
  },

  stopped(soundId: number) {
    usePlayback.setState((s) => {
      const playing = { ...s.playing };
      delete playing[soundId];
      return { playing };
    });
  },
};

/** The latest play of a sound, or undefined when it isn't playing. */
export const useNowPlaying = (soundId: number) =>
  usePlayback((s) => s.playing[soundId]);

/**
 * Animation timing for a progress indicator: runs for the play's duration,
 * starting part-way through if the play began before the indicator appeared
 * (e.g. the overlay opened, or the tab was switched, mid-play).
 *
 * Worked out once per play: recomputing it on a later render would move the
 * already-running animation ahead.
 */
export function useProgressTiming(nowPlaying: NowPlaying | undefined) {
  const [timing, setTiming] = useState(() => timingFor(nowPlaying));
  if (timing.key !== nowPlaying?.key) {
    const next = timingFor(nowPlaying);
    setTiming(next);
    return next.style;
  }
  return timing.style;
}

function timingFor(nowPlaying: NowPlaying | undefined) {
  if (!nowPlaying || nowPlaying.duration === null) {
    return { key: nowPlaying?.key, style: undefined };
  }
  const elapsed = Math.max(0, (Date.now() - nowPlaying.startedAt) / 1000);
  const style: React.CSSProperties = {
    animationDuration: `${nowPlaying.duration}s`,
    animationDelay: `${-elapsed}s`,
  };
  return { key: nowPlaying.key, style };
}

// Main window: report every change to the main process, which passes it on
// to the overlay. Returns an unsubscribe function.
export function syncPlaybackToOverlay() {
  return usePlayback.subscribe(
    (s) => void window.electronAPI.reportPlayback(s.playing),
  );
}

// Overlay: mirror what the main window reports. Returns an unsubscribe function.
export function syncPlaybackFromMain() {
  const api = window.electronAPI;
  let updated = false; // A pushed change beats the initial fetch
  api
    .getPlayback()
    .then((playing) => {
      if (!updated) usePlayback.setState({ playing });
    })
    .catch(console.error);
  return api.onPlaybackChanged((playing) => {
    updated = true;
    usePlayback.setState({ playing });
  });
}
