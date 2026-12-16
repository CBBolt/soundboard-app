import type { BoardLayout } from "../../../shared/types";

export const boardLayoutTypes = [
  "BOARD",
  "RADIAL",
  "CONSTELLATION",
  "HEX",
] as const satisfies readonly BoardLayout[];
