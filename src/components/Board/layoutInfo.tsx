import type { BoardLayout } from "../../shared/types";

import SoundboardIcon from "../../icons/SoundboardIcon";
import RadialIcon from "../../icons/RadialIcon";
import ConstellationIcon from "../../icons/ConstellationIcon";
import HexIcon from "../../icons/HexIcon";

/** Name and icon for each overlay layout (Boards tab, sidebar). */
export const layoutInfo: Record<
  BoardLayout,
  { label: string; icon: React.ReactNode }
> = {
  BOARD: {
    label: "Grid",
    icon: <SoundboardIcon className="icon stroke sml" />,
  },
  RADIAL: { label: "Radial", icon: <RadialIcon className="icon fill sml" /> },
  CONSTELLATION: {
    label: "Constellation",
    icon: <ConstellationIcon className="icon stroke sml" />,
  },
  HEX: { label: "Hex", icon: <HexIcon className="icon fill sml" /> },
};
