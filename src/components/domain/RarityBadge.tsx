import { cx, Frame, Tag } from "@core-nexus/ds";
import type { Sigil } from "@core-nexus/types/sigil";
import type { CSSProperties, ReactElement } from "react";

type Rarity = Sigil["rarity"];

const LABEL: Record<Rarity, string> = {
  common: "Common",
  rare: "Rare",
  epic: "Epic",
  legendary: "Legendary",
};

/**
 * Rarity of a Sigil, by increasing density: outline only, 25% dither,
 * 50% dither, solid (`--rarity-*`). Legendary: its swatch blinks slowly.
 */
export function RarityBadge({ rarity }: { rarity: Rarity }): ReactElement {
  return (
    <Tag variant="outline">
      <Frame
        as="span"
        aria-hidden="true"
        radius={0}
        className={cx(
          "size-5 -my-1",
          // Only the indicator blinks, slowly (--blink-slow-ticks).
          rarity === "legendary" && "animate-blink-slow",
        )}
        style={{ "--fill": `var(--rarity-${rarity})` } as CSSProperties}
      />
      {LABEL[rarity]}
    </Tag>
  );
}
