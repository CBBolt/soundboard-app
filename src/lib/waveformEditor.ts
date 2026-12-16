type DragTarget = "start" | "end" | "fadeIn" | "fadeOut" | "pan" | null;

export interface WaveformSettings {
  startTime: number;
  endTime: number;
  fadeIn: number;
  fadeOut: number;
  gain: number;
}

/** A preview playing through the trimmed part, for the playhead. */
export interface PlayheadState {
  startedAt: number; // Date.now() when it started
  from: number; // seconds into the sound
  to: number;
}

interface CanvasDrawerOptions {
  canvas: HTMLCanvasElement;
  audioBuffer: AudioBuffer;

  settings: WaveformSettings;

  onChange?: (settings: WaveformSettings) => void;
}

type ThemeColors = {
  background: string;
  accent: string;
  text: string;
  muted: string;
  border: string;
};

// Sizes in CSS pixels; multiplied by the canvas's pixel ratio when drawing.
const HIT = 8; // How close the pointer must be to grab a handle
const FADE_HANDLE_Y = 14; // Fade handles sit along the top edge
const FADE_HANDLE_R = 6;
const TRIM_TAB = { width: 10, height: 30 };
const BAR = { width: 2, gap: 1 };
const PADDING_Y = 8;

/** Resolves a CSS color (including var()) to something the canvas understands. */
function resolveColor(host: HTMLElement, value: string) {
  const probe = document.createElement("span");
  probe.style.display = "none";
  probe.style.color = value;
  (host.parentElement ?? document.body).appendChild(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

function readTheme(canvas: HTMLCanvasElement): ThemeColors {
  return {
    background: resolveColor(canvas, "var(--surface-2)"),
    accent: resolveColor(canvas, "var(--accent)"),
    text: resolveColor(canvas, "var(--text)"),
    muted: resolveColor(canvas, "var(--text-muted)"),
    border: resolveColor(canvas, "var(--border)"),
  };
}

export class WaveformEditor {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private audioBuffer: AudioBuffer;
  private colors: ThemeColors;

  private settings: WaveformSettings;
  private onChange?: (settings: WaveformSettings) => void;

  private rafPending = false;

  private viewStart = 0;
  private viewEnd = 0;

  private lastPanX = 0;

  private hover: DragTarget = null;
  private drag: DragTarget = null;

  private isDragging = false;
  private pointerId: number | null = null;

  private playhead: PlayheadState | null = null;

  constructor(options: CanvasDrawerOptions) {
    this.canvas = options.canvas;

    const ctx = this.canvas.getContext("2d");

    if (!ctx) {
      throw new Error("Could not create canvas context");
    }

    this.ctx = ctx;
    this.colors = readTheme(this.canvas);

    this.audioBuffer = options.audioBuffer;
    this.settings = options.settings;

    const duration = options.audioBuffer.duration;

    this.viewStart = 0;
    this.viewEnd = Math.min(options.settings.endTime * 1.1, duration);

    this.onChange = options.onChange;

    this.bindEvents();
    this.requestDraw();
  }

  // -----------------------------------
  // Public API
  // -----------------------------------

  public zoom(factor: number, centerTime?: number) {
    const duration = this.audioBuffer.duration;

    centerTime ??= (this.viewStart + this.viewEnd) * 0.5;

    const currentRange = this.viewEnd - this.viewStart;

    const newRange = Math.max(0.05, Math.min(duration, currentRange / factor));

    let start = centerTime - newRange * 0.5;
    let end = centerTime + newRange * 0.5;

    if (start < 0) {
      end -= start;
      start = 0;
    }

    if (end > duration) {
      start -= end - duration;
      end = duration;
    }

    this.viewStart = Math.max(0, start);
    this.viewEnd = Math.min(duration, end);

    this.requestDraw();
  }

  public setSettings(settings: Partial<WaveformSettings>) {
    this.settings = {
      ...this.settings,
      ...settings,
    };

    this.requestDraw();
  }

  public setAudioBuffer(buffer: AudioBuffer) {
    this.audioBuffer = buffer;
    this.requestDraw();
  }

  /** Shows a moving playhead while a preview plays; null hides it. */
  public setPlayhead(playhead: PlayheadState | null) {
    this.playhead = playhead;
    this.requestDraw();
  }

  /** Re-reads the theme colors (after the accent color changes). */
  public refreshTheme() {
    this.colors = readTheme(this.canvas);
    this.requestDraw();
  }

  public destroy() {
    this.unbindEvents();
    this.playhead = null;
  }

  // -----------------------------------
  // Event Binding
  // -----------------------------------

  private bindEvents() {
    this.canvas.addEventListener("wheel", this.handleWheel);
    this.canvas.addEventListener("pointerdown", this.handlePointerDown);
    this.canvas.addEventListener("pointermove", this.handlePointerMove);
    this.canvas.addEventListener("pointerup", this.handlePointerUp);
    this.canvas.addEventListener("pointerleave", this.handlePointerUp);
  }

  private unbindEvents() {
    this.canvas.removeEventListener("wheel", this.handleWheel);
    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    this.canvas.removeEventListener("pointermove", this.handlePointerMove);
    this.canvas.removeEventListener("pointerup", this.handlePointerUp);
    this.canvas.removeEventListener("pointerleave", this.handlePointerUp);
  }

  // -----------------------------------
  // Helpers
  // -----------------------------------

  /** Backing-store pixels per CSS pixel. */
  private get px() {
    return this.canvas.width / Math.max(1, this.canvas.clientWidth);
  }

  private isVisibleX(x: number) {
    const margin = TRIM_TAB.width * this.px;
    return x >= -margin && x <= this.canvas.width + margin;
  }

  private requestDraw() {
    if (this.rafPending) return;

    this.rafPending = true;

    requestAnimationFrame(() => {
      this.rafPending = false;
      this.draw();
    });
  }

  private getWidth() {
    return this.canvas.width;
  }

  private clampX(x: number) {
    return Math.max(0, Math.min(this.getWidth(), x));
  }

  private timeToX(time: number) {
    const range = this.viewEnd - this.viewStart;

    return ((time - this.viewStart) / range) * this.getWidth();
  }

  private xToTime(x: number) {
    const range = this.viewEnd - this.viewStart;

    return this.viewStart + (x / this.getWidth()) * range;
  }

  private getCanvasXY(e: PointerEvent): [number, number] {
    const rect = this.canvas.getBoundingClientRect();

    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;

    const x = this.clampX((e.clientX - rect.left) * scaleX);
    const y = (e.clientY - rect.top) * scaleY;

    return [x, y];
  }

  private handlePositions() {
    const { startTime, endTime, fadeIn, fadeOut } = this.settings;
    return {
      startX: this.timeToX(startTime),
      endX: this.timeToX(endTime),
      fadeInX: this.timeToX(Math.min(startTime + fadeIn, endTime)),
      fadeOutX: this.timeToX(Math.max(endTime - fadeOut, startTime)),
      fadeY: FADE_HANDLE_Y * this.px,
    };
  }

  /** Which handle (if any) is under the pointer. */
  private hitTest(x: number, y: number): DragTarget {
    const hit = HIT * this.px;
    const { startX, endX, fadeInX, fadeOutX, fadeY } = this.handlePositions();
    const nearFade = (hx: number) =>
      Math.abs(x - hx) < hit * 1.5 && Math.abs(y - fadeY) < hit * 1.5;

    if (nearFade(fadeInX)) return "fadeIn";
    if (nearFade(fadeOutX)) return "fadeOut";
    if (Math.abs(x - startX) < hit) return "start";
    if (Math.abs(x - endX) < hit) return "end";
    return null;
  }

  private emitChange() {
    this.onChange?.(this.settings);
  }

  // -----------------------------------
  // Pointer Events
  // -----------------------------------

  private handlePointerDown = (e: PointerEvent) => {
    e.preventDefault();

    this.canvas.setPointerCapture(e.pointerId);

    this.pointerId = e.pointerId;
    this.isDragging = true;

    const [x, y] = this.getCanvasXY(e);

    this.drag = this.hitTest(x, y) ?? "pan";
    if (this.drag === "pan") this.lastPanX = x;
    this.updateCursor();
  };

  private handlePointerMove = (e: PointerEvent) => {
    const [x, y] = this.getCanvasXY(e);

    // dragging
    if (this.isDragging && this.drag) {
      if (this.pointerId !== e.pointerId) return;

      const time = this.xToTime(x);
      const visibleRange = this.viewEnd - this.viewStart;

      switch (this.drag) {
        case "start":
          this.settings.startTime = Math.max(
            0,
            Math.min(time, this.settings.endTime - 0.01),
          );
          break;

        case "end":
          this.settings.endTime = Math.min(
            this.audioBuffer.duration,
            Math.max(time, this.settings.startTime + 0.01),
          );
          break;

        case "fadeIn":
          this.settings.fadeIn = Math.max(
            0,
            Math.min(
              time - this.settings.startTime,
              this.settings.endTime - this.settings.startTime,
            ),
          );
          break;

        case "fadeOut":
          this.settings.fadeOut = Math.max(
            0,
            Math.min(
              this.settings.endTime - time,
              this.settings.endTime - this.settings.startTime,
            ),
          );
          break;

        case "pan": {
          const dx = x - this.lastPanX;
          this.lastPanX = x;

          const deltaTime = dx * (visibleRange / this.canvas.width);

          const duration = this.audioBuffer.duration;

          let start = this.viewStart - deltaTime;
          let end = this.viewEnd - deltaTime;

          if (start < 0) {
            end -= start;
            start = 0;
          }

          if (end > duration) {
            start -= end - duration;
            end = duration;
          }

          this.viewStart = start;
          this.viewEnd = end;

          break;
        }
      }

      if (this.drag !== "pan") this.emitChange();
      this.draw();

      return;
    }

    const hover = this.hitTest(x, y);
    if (hover !== this.hover) {
      this.hover = hover;
      this.requestDraw();
    }
    this.updateCursor();
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (this.canvas.hasPointerCapture(e.pointerId)) {
      this.canvas.releasePointerCapture(e.pointerId);
    }

    this.isDragging = false;
    this.drag = null;
    this.pointerId = null;

    this.updateCursor();
  };

  private updateCursor() {
    const target = this.drag ?? this.hover;
    this.canvas.style.cursor =
      target === "pan"
        ? "grabbing"
        : target === "start" || target === "end"
          ? "ew-resize"
          : target
            ? "pointer"
            : "grab";
  }

  // -----------------------------------
  // Mouse Wheel
  // -----------------------------------

  private handleWheel = (e: WheelEvent) => {
    e.preventDefault();

    const rect = this.canvas.getBoundingClientRect();

    const x = ((e.clientX - rect.left) / rect.width) * this.canvas.width;

    const centerTime = this.xToTime(x);

    const factor = e.deltaY < 0 ? 1.25 : 0.8;

    this.zoom(factor, centerTime);
  };

  // -----------------------------------
  // Drawing
  // -----------------------------------

  /** Loudness multiplier at a time: the fades, applied to the waveform. */
  private envelope(time: number) {
    const { startTime, endTime, fadeIn, fadeOut } = this.settings;
    let env = 1;
    if (fadeIn > 0 && time < startTime + fadeIn) {
      env = Math.min(env, (time - startTime) / fadeIn);
    }
    if (fadeOut > 0 && time > endTime - fadeOut) {
      env = Math.min(env, (endTime - time) / fadeOut);
    }
    return Math.max(0, env);
  }

  private drawWaveform() {
    const { ctx, px } = this;
    const width = this.canvas.width;
    const height = this.canvas.height;
    const { startTime, endTime, gain = 1 } = this.settings;

    const data = this.audioBuffer.getChannelData(0);
    const sampleRate = this.audioBuffer.sampleRate;
    const step = (BAR.width + BAR.gap) * px;
    const barWidth = BAR.width * px;
    const mid = height / 2;
    const maxAmp = mid - PADDING_Y * px;

    for (let x = 0; x < width; x += step) {
      const t0 = this.xToTime(x);
      const t1 = this.xToTime(x + step);
      const from = Math.max(0, Math.floor(t0 * sampleRate));
      const to = Math.min(data.length, Math.ceil(t1 * sampleRate));

      let peak = 0;
      for (let i = from; i < to; i++) {
        const v = Math.abs(data[i]);
        if (v > peak) peak = v;
      }

      const t = (t0 + t1) / 2;
      const inside = t >= startTime && t <= endTime;
      const amp = peak * gain * (inside ? this.envelope(t) : 1);
      const h = Math.max(px, amp * maxAmp);

      ctx.fillStyle = inside ? this.colors.accent : this.colors.muted;
      ctx.globalAlpha = inside ? 1 : 0.35;
      ctx.fillRect(x, mid - h, barWidth, h * 2);
    }
    ctx.globalAlpha = 1;
  }

  private drawFadeCurve(fromX: number, toX: number, fadeY: number) {
    const { ctx, px } = this;
    const bottom = this.canvas.height - PADDING_Y * px;
    ctx.save();
    ctx.strokeStyle = this.colors.text;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1.5 * px;
    ctx.setLineDash([4 * px, 3 * px]);
    ctx.beginPath();
    ctx.moveTo(fromX, fromX < toX ? bottom : fadeY);
    ctx.lineTo(toX, fromX < toX ? fadeY : bottom);
    ctx.stroke();
    ctx.restore();
  }

  private drawTrimHandle(x: number, hovered: boolean) {
    const { ctx, px } = this;
    const height = this.canvas.height;
    const color = hovered ? this.colors.accent : this.colors.text;

    ctx.fillStyle = color;
    ctx.fillRect(x - px, 0, 2 * px, height);

    const w = TRIM_TAB.width * px;
    const h = TRIM_TAB.height * px;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, height / 2 - h / 2, w, h, 3 * px);
    ctx.fill();

    // Grip lines
    ctx.fillStyle = this.colors.background;
    for (const dy of [-5, 0, 5]) {
      ctx.fillRect(x - 2.5 * px, height / 2 + dy * px - px / 2, 5 * px, px);
    }
  }

  private drawFadeHandle(x: number, y: number, hovered: boolean) {
    const { ctx, px } = this;
    ctx.beginPath();
    ctx.arc(x, y, FADE_HANDLE_R * px, 0, Math.PI * 2);
    ctx.fillStyle = hovered ? this.colors.text : this.colors.accent;
    ctx.fill();
    ctx.lineWidth = 2 * px;
    ctx.strokeStyle = this.colors.background;
    ctx.stroke();
  }

  private drawPlayhead() {
    if (!this.playhead) return;
    const { from, to, startedAt } = this.playhead;
    const time = from + (Date.now() - startedAt) / 1000;
    if (time > to) {
      this.playhead = null;
      return;
    }

    const { ctx, px } = this;
    const x = this.timeToX(time);
    ctx.fillStyle = this.colors.text;
    ctx.fillRect(x - px, 0, 2 * px, this.canvas.height);

    this.requestDraw(); // Keep moving
  }

  public draw() {
    const { ctx, px } = this;
    const width = this.canvas.width;
    const height = this.canvas.height;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = this.colors.background;
    ctx.fillRect(0, 0, width, height);

    // Center line
    ctx.fillStyle = this.colors.border;
    ctx.fillRect(0, height / 2 - px / 2, width, px);

    this.drawWaveform();

    const { startX, endX, fadeInX, fadeOutX, fadeY } = this.handlePositions();

    // Dim what's trimmed off
    ctx.fillStyle = "rgb(0 0 0 / 0.35)";
    if (startX > 0) ctx.fillRect(0, 0, startX, height);
    if (endX < width) ctx.fillRect(endX, 0, width - endX, height);

    if (this.settings.fadeIn > 0) this.drawFadeCurve(startX, fadeInX, fadeY);
    if (this.settings.fadeOut > 0) this.drawFadeCurve(fadeOutX, endX, fadeY);

    this.drawPlayhead();

    if (this.isVisibleX(startX)) {
      this.drawTrimHandle(
        startX,
        this.hover === "start" || this.drag === "start",
      );
    }
    if (this.isVisibleX(endX)) {
      this.drawTrimHandle(endX, this.hover === "end" || this.drag === "end");
    }
    if (this.isVisibleX(fadeInX)) {
      this.drawFadeHandle(
        fadeInX,
        fadeY,
        this.hover === "fadeIn" || this.drag === "fadeIn",
      );
    }
    if (this.isVisibleX(fadeOutX)) {
      this.drawFadeHandle(
        fadeOutX,
        fadeY,
        this.hover === "fadeOut" || this.drag === "fadeOut",
      );
    }
  }
}
