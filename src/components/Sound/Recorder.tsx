import { useEffect, useRef, useState } from "react";
import { notify } from "../../store/notifications";

import SquareIcon from "../../icons/SquareIcon";
import CircleIcon from "../../icons/CircleIcon";
import TriangeIcon from "../../icons/TriangleIcon";
import SaveIcon from "../../icons/SaveIcon";
import { audioEngine } from "../../audio/AudioEngine";

type RecorderProps = {
  onSave: (blob: Blob, duration: number, mimeType: string) => void;
};

type RecorderConfig = {
  recording: boolean;
  playing: boolean;
  recordedBlob: Blob | null;
  recordedDuration: number;
  recordedMimeType: string;
};

export default function Recorder({ onSave }: RecorderProps) {
  const [config, setConfig] = useState<RecorderConfig>({
    recording: false,
    playing: false,
    recordedBlob: null,
    recordedDuration: 0,
    recordedMimeType: "",
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingStartedAtRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);
  const playbackRef = useRef<HTMLAudioElement | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const waveformRef = useRef<number[]>([]);

  const MAX_POINTS = 300;
  const VISUAL_GAIN = 5;

  // --------------------------------------------------
  // Waveform Drawing
  // --------------------------------------------------

  const draw = () => {
    const analyser = analyserRef.current;
    const canvas = canvasRef.current;

    if (!analyser || !canvas) return;

    animationRef.current = requestAnimationFrame(draw);

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    const dataArray = new Uint8Array(analyser.fftSize);

    analyser.getByteTimeDomainData(dataArray);

    let sum = 0;

    for (let i = 0; i < dataArray.length; i++) {
      const v = (dataArray[i] - 128) / 128;

      sum += v * v;
    }

    const volume = Math.sqrt(sum / dataArray.length);

    waveformRef.current.push(volume);

    if (waveformRef.current.length > MAX_POINTS) {
      waveformRef.current.shift();
    }

    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "#111";

    ctx.fillRect(0, 0, w, h);

    const barWidth = w / MAX_POINTS;

    waveformRef.current.forEach((v, i) => {
      const barHeight = Math.min(v * VISUAL_GAIN, 1) * h;

      ctx.fillStyle = "#00ff99";

      ctx.fillRect(
        i * barWidth,
        (h - barHeight) / 2,
        Math.max(barWidth - 1, 1),
        barHeight,
      );
    });
  };

  // --------------------------------------------------
  // Cleanup
  // --------------------------------------------------

  const stopVisualization = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
  };

  const stopAudioGraph = async () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;

    analyserRef.current = null;

    if (audioCtxRef.current) {
      await audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
  };

  const cleanup = async () => {
    stopVisualization();
    await stopAudioGraph();
  };

  // --------------------------------------------------
  // Start Recording
  // --------------------------------------------------

  const startRecording = async () => {
    try {
      waveformRef.current = [];
      chunksRef.current = [];

      setConfig((prev) => ({
        ...prev,
        recordedBlob: null,
      }));

      // No deviceId: record from the default mic so Windows per-app input
      // routing (Volume mixer) applies.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      streamRef.current = stream;

      // Visualization

      const audioCtx = new AudioContext();
      await audioCtx.resume();

      audioCtxRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);

      const analyser = audioCtx.createAnalyser();

      analyser.fftSize = 2048;

      source.connect(analyser);

      analyserRef.current = analyser;

      draw();

      // Recording

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";

      const recorder = new MediaRecorder(stream, {
        mimeType,
      });

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = (e) => {
        console.error("MediaRecorder error:", e);

        notify("ERROR", "Error recording sound!");

        setConfig((prev) => ({ ...prev, playing: false }));
        playbackRef.current = null;
        stopRecording();
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, {
          type: mimeType,
        });

        const startedAt = recordingStartedAtRef.current;

        const duration =
          startedAt != null ? (performance.now() - startedAt) / 1000 : 0;

        setConfig((prev) => ({
          ...prev,
          recordedBlob: blob,
          recordedDuration: duration,
          recordedMimeType: mimeType,
        }));

        recordingStartedAtRef.current = null;

        await cleanup();
      };

      recorder.onstart = () => {
        recordingStartedAtRef.current = performance.now();
      };

      recorder.start(250);

      setConfig((prev) => ({
        ...prev,
        recording: true,
      }));
    } catch (err) {
      console.error("Recording failed:", err);

      notify(
        "ERROR",
        "Recording failed! Check that a microphone is available.",
      );

      await cleanup();
    }
  };

  // --------------------------------------------------
  // Stop Recording
  // --------------------------------------------------

  const stopRecording = async () => {
    setConfig((prev) => ({
      ...prev,
      recording: false,
    }));

    const recorder = mediaRecorderRef.current;

    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    } else {
      await cleanup();
    }
  };

  // --------------------------------------------------
  // Playback
  // --------------------------------------------------

  const playRecording = async () => {
    if (!config.recordedBlob) return;

    // stopPlayback();

    try {
      const audio = await audioEngine.playBlob(config.recordedBlob, {
        duration: config.recordedDuration,
      });

      playbackRef.current = audio;

      setConfig((prev) => ({
        ...prev,
        playing: true,
      }));

      audio.onended = () => {
        playbackRef.current = null;

        setConfig((prev) => ({
          ...prev,
          playing: false,
        }));
      };
    } catch {
      setConfig((prev) => ({
        ...prev,
        playing: false,
      }));
    }
  };

  const stopPlayback = () => {
    if (playbackRef.current) audioEngine.stop(playbackRef.current);
    playbackRef.current = null;

    setConfig((prev) => ({
      ...prev,
      playing: false,
    }));
  };

  // --------------------------------------------------
  // Save
  // --------------------------------------------------

  const saveRecording = () => {
    if (!config.recordedBlob) return;

    onSave(
      config.recordedBlob,
      config.recordedDuration,
      config.recordedMimeType,
    );
  };

  // --------------------------------------------------
  // Unmount Cleanup
  // --------------------------------------------------

  useEffect(() => {
    // Release the mic, audio graph and any preview playback when the modal closes.
    return () => {
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.stop();
      }
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      void audioCtxRef.current?.close();
      if (playbackRef.current) audioEngine.stop(playbackRef.current);
    };
  }, []);

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div>
      <div className="flex-gap">
        {/* Record */}

        <div
          className="icon-btn"
          onClick={() =>
            !config.recording ? startRecording() : stopRecording()
          }
        >
          {!config.recording ? (
            <div className="flex-gap">
              <CircleIcon className="icon fill" />
              Record
            </div>
          ) : (
            <div className="flex-gap">
              <SquareIcon className="icon fill" />
              Stop
            </div>
          )}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={600}
        height={120}
        style={{
          width: "100%",
          background: "#111",
          marginTop: 12,
        }}
      />

      {config.recordedBlob && (
        <div className="flex-gap">
          <>
            <button
              onClick={() =>
                !config.playing ? playRecording() : stopPlayback()
              }
            >
              {config.playing ? (
                <div className="flex-gap">
                  <SquareIcon className="icon fill" />
                  Stop
                </div>
              ) : (
                <div className="flex-gap">
                  <TriangeIcon className="icon fill " />
                  Play
                </div>
              )}
            </button>

            <button className="primary" onClick={saveRecording}>
              <div className="flex-gap">
                <SaveIcon className="icon fill" />
                Save Recording
              </div>
            </button>
          </>
        </div>
      )}
    </div>
  );
}
