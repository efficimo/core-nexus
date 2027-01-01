import { NAV_ARCHITECTS } from "@core-nexus/components/icons/navIcons";
import { cx, PixelIcon } from "@core-nexus/ds";
import type { CSSProperties, ReactElement } from "react";
import halo from "./portraits/halo.png";
import type { Member } from "./types";

/** A mask of gen-portraits.mjs, two screen pixels per cell, painted in one colour. */
function Mask({
  src,
  w,
  color,
  className,
}: {
  src: string;
  w: number;
  color: string;
  className?: string;
}): ReactElement {
  const mask = `url("${src}") center bottom / ${w * 2}px 480px no-repeat`;
  return (
    <span
      className={cx("absolute inset-0", className)}
      style={{ background: color, mask, imageRendering: "pixelated" } as CSSProperties}
    />
  );
}

/** The dithered gradient behind the bust. */
export function Halo(): ReactElement {
  return <Mask src={halo} w={312} color="var(--paper)" />;
}

/**
 * The bust of a member, standing on the bottom edge of its box, centred; the
 * sides are cut when the box is narrower. Its silhouette is painted in ink
 * first, so it covers what is drawn behind.
 */
export function Portrait({ member }: { member: Member }): ReactElement {
  const { portrait } = member;
  if (portrait) {
    return (
      <span role="img" aria-label={`Portrait de ${member.name}`} className="absolute inset-0">
        <Mask src={portrait.shape} w={216} color="var(--ink)" />
        <Mask src={portrait.lit} w={216} color="var(--paper)" />
      </span>
    );
  }
  return (
    <span className="absolute inset-0 grid place-items-center">
      {/* On a solid ground: an icon has no silhouette to hide the halo. */}
      <span className="bg-ink p-4">
        <PixelIcon def={NAV_ARCHITECTS} scale={12} label={`Portrait de ${member.name}`} />
      </span>
    </span>
  );
}
