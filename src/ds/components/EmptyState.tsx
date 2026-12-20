import type { ReactElement, ReactNode } from "react";
import { ICONS } from "./icons/icons";
import { PixelIcon } from "./icons/PixelIcon";
import { Frame } from "./primitives/Frame";

type Props = {
  label: string;
  icon?: ReactNode;
  /** Corner radius in --px; unset: the global radius (toolbar, PixelStyleProvider). */
  radius?: number;
  /**
   * No frame of its own: only the centred content, for a container that
   * already paints the page dither (`<Panel empty>`).
   */
  bare?: boolean;
};

/**
 * Empty state: a frame filled with the page dither — a window onto the page
 * background, nothing to show here — and its icon and label on ink bands.
 * The dither is fixed to the viewport like the page's, so its dots line up
 * with the ones around the frame. The hatch stays for locked and error states.
 */
export function EmptyState({
  label,
  icon = <PixelIcon def={ICONS.diamond} scale={4} />,
  radius,
  bare,
}: Props): ReactElement {
  const content = (
    <>
      <span className="pband p-2 size-12 flex items-center justify-center text-[28px]">{icon}</span>
      <span className="pband plabel-sm">{label}</span>
    </>
  );
  const layout = "flex flex-col items-center justify-center gap-3 py-10 px-4";
  // Bare: centred in a container that already has its size and its dither.
  if (bare) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-4">
        {content}
      </div>
    );
  }
  return (
    <Frame radius={radius} fill="dither-page" className={layout}>
      {content}
    </Frame>
  );
}
