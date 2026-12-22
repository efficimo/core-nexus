import {
  GRID_SIDE,
  type Grid,
  fromIconJson as gridOfIconJson,
  gridToText,
  toIconJson as iconJsonOf,
  type PixelIconJson,
  parseGrid,
} from "../../../ds/components/icons/grid";

/**
 * The forge's text formats: the `.txt` grid of the logo sources (logos/)
 * and the app's stored icon (JSON). Both are read and checked by the design
 * system's grid module (ds grid.ts), the one parser of the pixel grids; the
 * forge only narrows the result to what it edits: ink, no header.
 */
export const TXT_LIMITS = GRID_SIDE;

export type TxtResult = { ok: true; grid: Grid } | { ok: false; error: string };

/**
 * A `.txt` grid: `#` lit, `.` off, one line per row. Read like the scripts
 * read it (gen-80.py, gen-24.py): split on line feeds, empty lines dropped;
 * a CR before the line feed and spaces at the ends of a line are tolerated,
 * so a grid pasted from elsewhere reads.
 */
export function parseTxt(text: string): TxtResult {
  const r = parseGrid(text);
  if (!r.ok) return r;
  const [word] = Object.keys(r.header);
  if (word !== undefined) {
    return { ok: false, error: `The line “${word}” is for a cursor; only rows are allowed.` };
  }
  return { ok: true, grid: r.grid };
}

/** The `.txt` of a grid, as the logo sources store it: a line feed after every row. */
export function toTxt(g: Grid): string {
  return gridToText(g);
}

/** The app's stored icon (PixelIconJson of the design system): `{ w, h, rows }`. */
export type IconJson = PixelIconJson;

export function toIconJson(g: Grid): IconJson {
  return iconJsonOf(g);
}

/**
 * Reads a `.txt` grid, or the app's JSON icon (`{ w, h, rows }`), from
 * pasted, opened or dropped text.
 */
export function readGrid(text: string): TxtResult {
  const trimmed = text.trim();
  if (!trimmed.startsWith("{")) return parseTxt(text);
  try {
    const { rows } = JSON.parse(trimmed) as { rows?: unknown };
    if (Array.isArray(rows) && rows.every((r) => typeof r === "string")) {
      return parseTxt(rows.join("\n"));
    }
    return { ok: false, error: "This JSON has no rows." };
  } catch {
    return { ok: false, error: "This is not valid JSON." };
  }
}

/** The grid of a stored icon, after the same checks as a `.txt`. */
export function fromIconJson(def: IconJson): TxtResult {
  const r = gridOfIconJson(def);
  return r.ok ? { ok: true, grid: r.grid } : r;
}
