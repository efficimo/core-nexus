import { fromRows, type Grid, toRows } from "./grid";

/**
 * The `.txt` grid of the logo sources (logos/): `#` lit, `.` off, one line
 * per row. Read like the scripts read it (gen-80.py, gen-24.py): split on
 * line feeds, empty lines dropped. A CR before the line feed and spaces at
 * the ends of a line are tolerated, so a grid pasted from elsewhere reads.
 */
export const TXT_LIMITS = { min: 1, max: 128 } as const;

export type TxtResult = { ok: true; grid: Grid } | { ok: false; error: string };

export function parseTxt(text: string): TxtResult {
  const rows = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l !== "");
  if (rows.length === 0) return { ok: false, error: "The grid is empty." };
  const w = rows[0]?.length ?? 0;
  const { min, max } = TXT_LIMITS;
  if (w < min || w > max || rows.length < min || rows.length > max) {
    return {
      ok: false,
      error: `The grid is ${w} × ${rows.length}; each side must be ${min} to ${max} cells.`,
    };
  }
  for (const [y, row] of rows.entries()) {
    if (row.length !== w) {
      return { ok: false, error: `Row ${y + 1} has ${row.length} cells, the first has ${w}.` };
    }
    const bad = row.search(/[^#.]/);
    if (bad >= 0) {
      return {
        ok: false,
        error: `Row ${y + 1}, column ${bad + 1}: “${row[bad]}”; only “#” and “.” are allowed.`,
      };
    }
  }
  return { ok: true, grid: fromRows(rows) };
}

/** The `.txt` of a grid, as the logo sources store it: a line feed after every row. */
export function toTxt(g: Grid): string {
  return `${toRows(g).join("\n")}\n`;
}

/** The app's stored icon (PixelIconDef of the design system): `{ w, h, rows }`. */
export type IconJson = { w: number; h: number; rows: string[] };

export function toIconJson(g: Grid): IconJson {
  return { w: g.w, h: g.h, rows: toRows(g) };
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
  if (def.rows.length !== def.h || def.rows.some((r) => r.length !== def.w)) {
    return { ok: false, error: `The rows do not match the size ${def.w} × ${def.h}.` };
  }
  return parseTxt(def.rows.join("\n"));
}
