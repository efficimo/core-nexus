import { canEdit, type ForgeDoc, flatten, type LayerId, withLayer } from "./doc";
import { type Point, setCells } from "./grid";
import { bresenham, floodRegion, rectCells } from "./ops";

export type Tool = "pencil" | "eraser" | "fill" | "line" | "rect";

export const TOOLS: readonly { id: Tool; label: string; key: string }[] = [
  { id: "pencil", label: "Pencil", key: "b" },
  { id: "eraser", label: "Eraser", key: "e" },
  { id: "fill", label: "Fill", key: "g" },
  { id: "line", label: "Line", key: "l" },
  { id: "rect", label: "Rectangle", key: "r" },
];

export type Stroke = {
  tool: Tool;
  layer: LayerId;
  /** 1 paints, 0 erases (the eraser, a right click or Shift). */
  value: 0 | 1;
  mirror: boolean;
};

/**
 * One application of a tool on the active layer, from `from` to `to`:
 * - pencil and eraser: the segment between the two pointer positions, so a
 *   fast drag leaves no gap (apply it to the current document);
 * - line and rectangle: the shape from the press to the pointer (apply it
 *   to the document as it was at the press, for a live preview);
 * - fill: the region of `to`, measured on the flattened image (the duck's
 *   outline on the base stops a fill on the accessory), written to the
 *   active layer.
 * A locked layer is left unchanged (same document).
 */
export function applyStroke(doc: ForgeDoc, s: Stroke, from: Point, to: Point): ForgeDoc {
  if (!canEdit(doc, s.layer)) return doc;
  const grid = doc[s.layer];
  const value = s.tool === "eraser" ? 0 : s.value;
  let cells: Point[];
  switch (s.tool) {
    case "pencil":
    case "eraser":
    case "line":
      cells = bresenham(from[0], from[1], to[0], to[1]);
      break;
    case "rect":
      cells = rectCells(from[0], from[1], to[0], to[1]);
      break;
    case "fill": {
      const flat = flatten(doc);
      cells = floodRegion(flat, to[0], to[1]);
      if (s.mirror) cells = cells.concat(floodRegion(flat, grid.w - 1 - to[0], to[1]));
      return withLayer(doc, s.layer, setCells(grid, cells, value));
    }
  }
  return withLayer(doc, s.layer, setCells(grid, cells, value, s.mirror));
}

/** Tools that redraw their shape from the press at each move. */
export function isShapeTool(tool: Tool): boolean {
  return tool === "line" || tool === "rect";
}
