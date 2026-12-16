// Line glyphs for the overlay's round buttons. Sized and colored by the
// global .ov-glyph / .ov-stop classes (see controller.css).

export const MoveGlyph = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="ov-glyph">
    <path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" />
  </svg>
);

export const CloseGlyph = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="ov-glyph">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const ChevronGlyph = ({ dir }: { dir: "left" | "right" }) => (
  <svg viewBox="0 0 24 24" aria-hidden className="ov-glyph">
    <polyline points={dir === "left" ? "15 5 8 12 15 19" : "9 5 16 12 9 19"} />
  </svg>
);

export const StopGlyph = () => <span aria-hidden className="ov-stop" />;
