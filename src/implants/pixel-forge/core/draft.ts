import type { ForgeDoc, LayerId } from "./doc";
import { FORMATS, type FormatId, formatForSize } from "./formats";
import { fromIconJson, type IconJson, toIconJson } from "./txt";

/**
 * The draft kept in localStorage between visits: both layers (as text
 * rows), the lock, the format and the name. Nothing leaves the browser.
 */
export const DRAFT_KEY = "core-nexus:pixel-forge:draft";

export type Draft = {
  doc: ForgeDoc;
  format: FormatId;
  layer: LayerId;
  name: string;
};

type Stored = {
  v: 1;
  name: string;
  format: FormatId;
  layer: LayerId;
  baseLocked: boolean;
  base: IconJson;
  accessory: IconJson;
};

export function serializeDraft(d: Draft): string {
  const stored: Stored = {
    v: 1,
    name: d.name,
    format: d.format,
    layer: d.layer,
    baseLocked: d.doc.baseLocked,
    base: toIconJson(d.doc.base),
    accessory: toIconJson(d.doc.accessory),
  };
  return JSON.stringify(stored);
}

/** The draft of a stored string; null when absent, unreadable or inconsistent. */
export function parseDraft(text: string | null): Draft | null {
  if (!text) return null;
  try {
    const s = JSON.parse(text) as Partial<Stored>;
    if (s.v !== 1 || !s.base || !s.accessory) return null;
    const base = fromIconJson(s.base);
    const accessory = fromIconJson(s.accessory);
    if (!base.ok || !accessory.ok) return null;
    if (base.grid.w !== accessory.grid.w || base.grid.h !== accessory.grid.h) return null;
    const { w, h } = base.grid;
    // An unknown format (one since removed), or one of another size than the
    // grid: the format of the grid's size.
    const known = FORMATS.find((f) => f.id === s.format);
    const fits = known && (known.size === undefined || (known.size === w && known.size === h));
    const format = fits ? known.id : formatForSize(w, h).id;
    return {
      doc: { base: base.grid, accessory: accessory.grid, baseLocked: s.baseLocked === true },
      format,
      layer: s.layer === "base" ? "base" : "accessory",
      name: typeof s.name === "string" ? s.name : "",
    };
  } catch {
    return null;
  }
}
