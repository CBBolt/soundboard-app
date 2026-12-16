import { useEffect, useLayoutEffect, useRef, useState } from "react";

import styles from "./_styles/GlobalTooltip.module.css";

type TooltipState = {
  visible: boolean;
  text: string;
  x: number;
  y: number;
};

const OFFSET = 12;
const SCREEN_PADDING = 8;

/** Places the tooltip next to the cursor, flipping it to stay on screen. */
function placeTooltip(el: HTMLElement, x: number, y: number) {
  const width = el.offsetWidth;
  const height = el.offsetHeight;

  let left = x + OFFSET;
  let top = y + OFFSET;

  if (left + width > window.innerWidth - SCREEN_PADDING)
    left = x - width - OFFSET;
  if (left < SCREEN_PADDING) left = SCREEN_PADDING;

  if (top + height > window.innerHeight - SCREEN_PADDING)
    top = y - height - OFFSET;
  if (top < SCREEN_PADDING) top = SCREEN_PADDING;

  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
}

export default function GlobalTooltip() {
  const [tooltip, setTooltip] = useState<TooltipState>({
    visible: false,
    text: "",
    x: 0,
    y: 0,
  });

  const tooltipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const show = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      const el = target.closest<HTMLElement>("[data-tooltip]");
      const text = el?.getAttribute("data-tooltip");

      // data-tooltip-overflow: only when the text is cut off (e.g. .truncate)
      const fits =
        el?.hasAttribute("data-tooltip-overflow") &&
        el.scrollWidth <= el.clientWidth;

      if (!text || fits) {
        setTooltip((prev) =>
          prev.visible ? { ...prev, visible: false } : prev,
        );
        return;
      }

      setTooltip({ visible: true, text, x: e.clientX, y: e.clientY });
    };

    const move = (e: MouseEvent) => {
      setTooltip((prev) =>
        prev.visible ? { ...prev, x: e.clientX, y: e.clientY } : prev,
      );
    };

    document.addEventListener("mouseover", show);
    document.addEventListener("mousemove", move);

    return () => {
      document.removeEventListener("mouseover", show);
      document.removeEventListener("mousemove", move);
    };
  }, []);

  // Measure after the text renders, before paint, so there's no flicker.
  useLayoutEffect(() => {
    if (tooltip.visible && tooltipRef.current) {
      placeTooltip(tooltipRef.current, tooltip.x, tooltip.y);
    }
  }, [tooltip]);

  if (!tooltip.visible) return null;

  return (
    <div ref={tooltipRef} className={styles["global-tooltip"]}>
      {tooltip.text}
    </div>
  );
}
