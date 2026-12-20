import { ImplantsIcon } from "@core-nexus/components/icons/navIcons";
import { PixelIcon, type PixelIconDef } from "@core-nexus/ds";
import type { ReactElement } from "react";

type Props = {
  /** The implant's pixel icon; absent, the generic implant icon stands in. */
  icon?: PixelIconDef;
  /** Side of the box, in px: the icon takes the largest whole factor that fits. */
  box: number;
};

/**
 * An implant's icon in strict pixel art: scaled by a whole factor only,
 * never reduced (an icon larger than the box shows at one cell per pixel).
 * Without an icon (none drawn yet), the generic
 * implant icon of the navigation.
 */
export function ImplantIcon({ icon, box }: Props): ReactElement {
  if (!icon) return <ImplantsIcon cell={Math.max(1, Math.floor(box / 16))} />;
  const scale = Math.max(1, Math.floor(box / Math.max(icon.w, icon.h)));
  return <PixelIcon def={icon} scale={scale} />;
}
