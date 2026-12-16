import { useEffect, useRef, useState } from "react";
import {
  WaveformEditor,
  type WaveformSettings,
} from "../../lib/waveformEditor";
import { useNowPlaying } from "../../store/playback";

import VolumeSlider from "../VolumeSlider";
import LoadingSpinner from "../LoadingSpinner";

import TriangeIcon from "../../icons/TriangleIcon";
import SquareIcon from "../../icons/SquareIcon";

import styles from "../../styles/SoundClipEditor.module.css";

type Props = {
  blob: Blob;
  sound: Sound;
  playSound: (sound: Sound) => void;
  stopSound: () => void;
  onChange: (data: Partial<Sound>) => void;
};

/**
 * Sizes the canvas backing store to its CSS size times the screen's pixel ratio.
 * WaveformEditor works in backing-store pixels, so no context transform is needed.
 */
function fitCanvasToDisplay(canvas: HTMLCanvasElement) {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;

  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
}

/** 83.456 → "1:23.46" */
function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, "0")}`;
}

// Trim, fades and volume for a sound, on its waveform.
export default function SoundClipEditor({
  blob,
  sound,
  playSound,
  stopSound,
  onChange,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const waveformRef = useRef<WaveformEditor | null>(null);

  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);

  const [settings, setSettings] = useState<WaveformSettings>({
    startTime: sound.startTime ?? 0,
    endTime: sound.endTime ?? 0,
    gain: sound.gain ?? 0.5,
    fadeIn: sound.fadeIn ?? 0,
    fadeOut: sound.fadeOut ?? 0,
  });

  // Latest values for the long-lived waveform editor callbacks.
  const settingsRef = useRef(settings);
  const onChangeRef = useRef(onChange);

  const { startTime, endTime, gain, fadeIn, fadeOut } = settings;
  const nowPlaying = useNowPlaying(sound.id);

  /** Every settings change goes through here so the parent stays in sync. */
  const updateSettings = (next: WaveformSettings) => {
    setSettings(next);
    onChangeRef.current(next);
  };

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Push settings into the canvas editor (slider changes, initial end time).
  useEffect(() => {
    settingsRef.current = settings;
    waveformRef.current?.setSettings(settings);
  }, [settings]);

  // Move the playhead while this sound plays.
  useEffect(() => {
    const from = settingsRef.current.startTime;
    waveformRef.current?.setPlayhead(
      nowPlaying
        ? {
            startedAt: nowPlaying.startedAt,
            from,
            to:
              from +
              (nowPlaying.duration ?? settingsRef.current.endTime - from),
          }
        : null,
    );
  }, [nowPlaying, audioBuffer]);

  // Decode the audio once per blob.
  useEffect(() => {
    let cancelled = false;
    const ctx = new AudioContext();

    void (async () => {
      const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
      if (cancelled) return;

      const initial = {
        ...settingsRef.current,
        endTime: settingsRef.current.endTime || decoded.duration,
      };
      setSettings(initial);
      onChangeRef.current(initial);
      setAudioBuffer(decoded);
    })().finally(() => void ctx.close());

    return () => {
      cancelled = true;
    };
  }, [blob]);

  // Create the canvas editor once the decoded audio (and so the canvas) exists.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !audioBuffer) return;

    fitCanvasToDisplay(canvas);

    const editor = new WaveformEditor({
      canvas,
      audioBuffer,
      settings: { ...settingsRef.current },
      onChange: (data) => {
        const next = { ...data };
        settingsRef.current = next;
        setSettings(next);
        onChangeRef.current(next);
      },
    });
    waveformRef.current = editor;
    editor.draw();

    const observer = new ResizeObserver(() => {
      fitCanvasToDisplay(canvas);
      editor.draw();
    });
    observer.observe(canvas);

    return () => {
      observer.disconnect();
      editor.destroy();
      waveformRef.current = null;
    };
  }, [audioBuffer]);

  return (
    <div className={styles.clip}>
      <div className={styles.toolbar}>
        {nowPlaying ? (
          <button className="ghost" onClick={stopSound}>
            <SquareIcon className="icon fill sml" />
            Stop
          </button>
        ) : (
          <button
            className="ghost"
            disabled={!audioBuffer}
            onClick={() => playSound({ ...sound, ...settings })}
          >
            <TriangeIcon className="icon fill sml" />
            Preview
          </button>
        )}
        {audioBuffer && (
          <span className={styles.length}>
            <strong>{(endTime - startTime).toFixed(2)} s</strong>
            <span className="muted">
              {" "}
              of {audioBuffer.duration.toFixed(2)} s
            </span>
          </span>
        )}
        <span className={`muted ${styles.hint}`}>
          Scroll to zoom, drag to pan
        </span>
      </div>

      <div className={styles.wave}>
        {audioBuffer ? (
          <canvas ref={canvasRef} className={styles.canvas} />
        ) : (
          <LoadingSpinner />
        )}
      </div>

      {audioBuffer && (
        <div className={styles.readout}>
          <span>
            <span className="muted">Start</span> {formatTime(startTime)}
          </span>
          <span>
            <span className="muted">Fade in</span> {fadeIn.toFixed(2)} s
          </span>
          <span>
            <span className="muted">Fade out</span> {fadeOut.toFixed(2)} s
          </span>
          <span>
            <span className="muted">End</span> {formatTime(endTime)}
          </span>
        </div>
      )}

      <div className={styles.volume}>
        <span>Volume</span>
        <VolumeSlider
          value={gain}
          onChange={(val) => updateSettings({ ...settings, gain: val })}
        />
      </div>
    </div>
  );
}
