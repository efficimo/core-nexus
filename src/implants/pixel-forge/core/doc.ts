import { createGrid, type Grid, litCount, placeGrid, resizeGrid } from "./grid";

/**
 * A forge drawing: two layers of the same size. The base holds the model
 * (the duck) and is locked by default; the accessory takes the decoration.
 * Unlocking the base lets the pixels a decoration covers be removed.
 */
export type LayerId = "base" | "accessory";

export type ForgeDoc = {
  readonly base: Grid;
  readonly accessory: Grid;
  readonly baseLocked: boolean;
};

export function createDoc(w: number, h: number, base?: Grid): ForgeDoc {
  return {
    base: base ? placeGrid(base, w, h) : createGrid(w, h),
    accessory: createGrid(w, h),
    baseLocked: base !== undefined,
  };
}

export function docSize(doc: ForgeDoc): { w: number; h: number } {
  return { w: doc.base.w, h: doc.base.h };
}

/** The layer a tool may draw on: the base only when it is unlocked. */
export function canEdit(doc: ForgeDoc, layer: LayerId): boolean {
  return layer === "accessory" || !doc.baseLocked;
}

/** The document with `layer` replaced; refused (same doc) on a locked base. */
export function withLayer(doc: ForgeDoc, layer: LayerId, grid: Grid): ForgeDoc {
  if (!canEdit(doc, layer) || doc[layer] === grid) return doc;
  return { ...doc, [layer]: grid };
}

/**
 * The document with `layer` emptied: the other layer, the size and the
 * lock are kept. Refused (same doc) on a locked base or an empty layer, so
 * the caller can tell whether there is anything to clear.
 */
export function clearLayer(doc: ForgeDoc, layer: LayerId): ForgeDoc {
  if (!canEdit(doc, layer) || litCount(doc[layer]) === 0) return doc;
  return withLayer(doc, layer, createGrid(doc.base.w, doc.base.h));
}

/**
 * The single layer the spec requires on export: a cell is lit when either
 * layer lights it. A covered pixel is not kept "under" anything — there is
 * no under in one layer; removing it is done on the unlocked base.
 */
export function flatten(doc: ForgeDoc): Grid {
  const { w, h } = docSize(doc);
  const out = createGrid(w, h);
  for (let i = 0; i < out.cells.length; i++) {
    out.cells[i] = (doc.base.cells[i] ?? 0) | (doc.accessory.cells[i] ?? 0);
  }
  return out;
}

/** Both layers resized to `w` x `h`, drawings kept centred. */
export function resizeDoc(doc: ForgeDoc, w: number, h: number): ForgeDoc {
  return { ...doc, base: resizeGrid(doc.base, w, h), accessory: resizeGrid(doc.accessory, w, h) };
}
