import type { PixelIconDef } from "@core-nexus/ds";

export type Member = {
  /** In the address of the sheet: /squad/#<id>. */
  id: string;
  name: string;
  /** The name the lore gives: "Le Gardien". */
  title: string;
  role: string;
  quote: string;
  summary: string;
  duties: readonly string[];
  /** What binds them to someone else of the lore (Pixo, for the Architects). */
  bond: { with: string; text: string };
  scenes: readonly string[];
  /** The bottom-right block of the card, one word per line; the last one stands out. */
  motto: readonly string[];
  /** Their own icon: a 46 x 46 grid of Pixel Forge (components/icons/emblems). */
  icon: PixelIconDef;
  /**
   * The bust: two masks written by scripts/gen-portraits.mjs. Without it,
   * the card shows the bust of the Architects icon.
   */
  portrait?: { lit: string; shape: string };
};

export type Squad = {
  /** In the address of the section: /squad/#<id>. Never the id of a member. */
  id: string;
  name: string;
  motto: string;
  mission: string;
  members: readonly Member[];
};
