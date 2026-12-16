import { useEffect, useMemo, useState } from "react";
import { useTutorial } from "./tutorialStore";

import styles from "./_styles/Tutorial.module.css";

export default function TutorialOverlay() {
  const state = useTutorial();
  const { next, prev, stop } = state;

  const flow = state.flows?.[state.currentFlowId];
  const step = flow?.steps?.[state.stepIndex];

  // Identifies the current step; a found target only counts for its own step,
  // so nothing needs resetting when the step changes.
  const stepKey =
    state.active && step?.target
      ? `${state.currentFlowId}:${state.stepIndex}`
      : null;

  const [found, setFound] = useState<{ key: string; el: HTMLElement } | null>(
    null,
  );
  const targetEl = found && found.key === stepKey ? found.el : null;

  const [measured, setMeasured] = useState<{
    el: HTMLElement;
    rect: DOMRect;
  } | null>(null);
  const rect = measured && measured.el === targetEl ? measured.rect : null;

  const hasTarget = !!targetEl && !!rect;

  // ----------------------------------------
  // Tooltip positioning
  // ----------------------------------------
  const tooltipStyle = useMemo(() => {
    if (!rect) {
      return {
        top: "25%",
        left: "50%",
        transform: "translateX(-50%)",
      };
    }

    const gap = 12;

    // Flip to the other side when the preferred one has no room
    // (e.g. a button at the bottom of the window).
    const ROOM_Y = 140;
    const ROOM_X = 320;
    let placement = step?.placement ?? "bottom";
    if (placement === "bottom" && rect.bottom + ROOM_Y > window.innerHeight)
      placement = "top";
    else if (placement === "top" && rect.top < ROOM_Y) placement = "bottom";
    else if (placement === "right" && rect.right + ROOM_X > window.innerWidth)
      placement = "left";
    else if (placement === "left" && rect.left < ROOM_X) placement = "right";

    switch (placement) {
      case "top":
        return {
          top: rect.top - gap,
          left: rect.left + rect.width / 2,
          transform: "translate(-50%, -100%)",
        };

      case "left":
        return {
          top: rect.top + rect.height / 2,
          left: rect.left - gap,
          transform: "translate(-100%, -50%)",
        };

      case "right":
        return {
          top: rect.top + rect.height / 2,
          left: rect.right + gap,
          transform: "translateY(-50%)",
        };

      case "bottom":
      default:
        return {
          top: rect.bottom + gap,
          left: rect.left + rect.width / 2,
          transform: "translateX(-50%)",
        };
    }
  }, [rect, step?.placement]);

  // ----------------------------------------
  // Find target element
  // ----------------------------------------
  useEffect(() => {
    const selector = step?.target;
    if (!stepKey || !selector) return;

    let raf: number;
    let attempts = 0;
    const maxAttempts = 120;

    const find = () => {
      // First match that is actually shown: narrow layouts keep a hidden
      // copy of some controls (e.g. the board list's New board button).
      const el =
        [...document.querySelectorAll<HTMLElement>(selector)].find(
          (e) => e.getClientRects().length > 0,
        ) ?? null;

      if (el) {
        setFound({ key: stepKey, el });
        return;
      }

      attempts++;

      // Gives up after ~2s; the step then shows without a highlight.
      if (attempts < maxAttempts) raf = requestAnimationFrame(find);
    };

    raf = requestAnimationFrame(find);

    return () => cancelAnimationFrame(raf);
  }, [stepKey, step?.target]);

  // ----------------------------------------
  // Track position
  // ----------------------------------------
  useEffect(() => {
    if (!state.active || !targetEl) return;

    const update = () => {
      if (!document.body.contains(targetEl)) {
        setFound(null);
        return;
      }

      setMeasured({ el: targetEl, rect: targetEl.getBoundingClientRect() });
    };

    update();

    const observer = new ResizeObserver(update);

    observer.observe(targetEl);

    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [state.active, targetEl]);

  // ----------------------------------------
  // Click target mode
  // ----------------------------------------
  useEffect(() => {
    if (!state.active || !targetEl || step?.advance !== "click-target") {
      return;
    }

    const handler = (e: MouseEvent) => {
      if (targetEl.contains(e.target as Node)) {
        next();
      }
    };

    document.addEventListener("click", handler, true);

    return () => {
      document.removeEventListener("click", handler, true);
    };
  }, [state.active, targetEl, step, next]);

  // ----------------------------------------
  // Auto advance
  // ----------------------------------------
  useEffect(() => {
    if (!state.active || step?.advance !== "auto") return;

    const timeout = setTimeout(next, step.delayMs ?? 1500);

    return () => clearTimeout(timeout);
  }, [state.active, step, next]);

  if (!state.active || !step || !flow) {
    return null;
  }

  // A click-target step moves on when the highlighted item is clicked.
  const waitingForClick = step.advance === "click-target" && hasTarget;
  const isFirst = state.stepIndex === 0;
  const isLast = state.stepIndex === flow.steps.length - 1;

  return (
    <div className={styles.overlay}>
      {hasTarget ? (
        <div
          className={styles.highlight}
          style={{
            left: rect.left - 8,
            top: rect.top - 8,
            width: rect.width + 16,
            height: rect.height + 16,
          }}
        />
      ) : (
        <div className={styles.dim} />
      )}

      <div className={styles.tooltip} style={tooltipStyle}>
        <button
          className={`ghost ${styles.close}`}
          onClick={stop}
          data-tooltip="Close tutorial"
          aria-label="Close tutorial"
        >
          ×
        </button>

        <p>{step.text}</p>

        <div className={styles.controls}>
          <button
            className="ghost"
            onClick={prev}
            disabled={isFirst}
            data-tooltip="Previous step"
            aria-label="Previous step"
          >
            <Chevron dir="left" />
          </button>

          {waitingForClick && (
            <span className={styles.hint}>Click the highlighted item</span>
          )}

          {isLast ? (
            <button className="primary" onClick={next}>
              Done
            </button>
          ) : (
            <button
              className={waitingForClick ? "ghost" : "primary"}
              onClick={next}
              disabled={waitingForClick}
              data-tooltip="Next step"
              aria-label="Next step"
            >
              <Chevron dir="right" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" className={styles.chevron} aria-hidden>
      <path d={dir === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
    </svg>
  );
}
