import type { ReactElement, ReactNode } from "react";
import { cx } from "../utils/cx";
import { Frame } from "./primitives/Frame";
import { PixelGlyph } from "./primitives/PixelGlyph";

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
  icon = <PixelGlyph glyph="diamond" cell={4} />,
  radius,
  bare,
}: Props): ReactElement {
  const content = (
    <>
      <span className="pband p-2 size-12 flex items-center justify-center text-[28px]">{icon}</span>
      <span className="pband px-2 py-1 plabel-sm">{label}</span>
    </>
  );
  const layout = "flex flex-col items-center justify-center gap-3 py-10 px-4";
  if (bare) return <div className={cx(layout, "h-full")}>{content}</div>;
  return (
    <Frame radius={radius} fill="dither-page" className={layout}>
      {content}
    </Frame>
  );
}
