import { useEffect, useState } from "react";

export const clampVolume = (v: number) => Math.max(0, Math.min(1, v));

export function getContrastTextColor(color: string) {
  const hex = color.replace("#", "");

  const normalized =
    hex.length === 3
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex;

  // WCAG relative luminance: linearize each sRGB channel, then weight them.
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(normalized.substring(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;

  // Above ~0.18, black text has more contrast than white.
  return luminance > 0.179 ? "black" : "white";
}

export function useContainerWidth(ref: React.RefObject<HTMLElement>) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!ref.current) return;

    const el = ref.current;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      setWidth(entry.contentRect.width);
    });

    observer.observe(el);

    return () => observer.disconnect();
  }, [ref]);

  return width;
}
