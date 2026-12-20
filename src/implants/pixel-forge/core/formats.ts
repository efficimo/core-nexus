import { AVATAR } from "./avatar";

/**
 * The grid formats of the forge: the presets, and the free format. Each
 * preset carries its guides, drawn over the grid and hideable; they are
 * data here, the screen draws them.
 */
export type Guide =
  | { kind: "circle"; id: string; label: string; cx: number; cy: number; r: number }
  | { kind: "rect"; id: string; label: string; x: number; y: number; w: number; h: number };

export type FormatId = "16" | "24" | "32" | "46" | "80" | "free";

export type Format = {
  id: FormatId;
  label: string;
  /** Fixed size; the free format takes the user's. */
  size?: number;
  guides: Guide[];
};

const C = AVATAR.center;
/** Centre of the duck in its own 46 grid: (40 − 17, 40 − 17). */
const D = AVATAR.center - AVATAR.anchor;

export const FORMATS: readonly Format[] = [
  { id: "16", label: "16", size: 16, guides: [] },
  { id: "24", label: "24", size: 24, guides: [] },
  { id: "32", label: "32", size: 32, guides: [] },
  {
    id: "46",
    label: "46",
    size: AVATAR.duckSize,
    guides: [
      { kind: "circle", id: "duck", label: "Duck extent r 26.24", cx: D, cy: D, r: AVATAR.duck },
    ],
  },
  {
    id: "80",
    label: "80 avatar",
    size: AVATAR.size,
    guides: [
      { kind: "circle", id: "crop", label: "Round crop r 40", cx: C, cy: C, r: AVATAR.crop },
      { kind: "circle", id: "safe", label: "Safe zone r 38", cx: C, cy: C, r: AVATAR.safe },
      { kind: "circle", id: "duck", label: "Duck extent r 26.24", cx: C, cy: C, r: AVATAR.duck },
      {
        kind: "rect",
        id: "anchor",
        label: "Duck anchor (17, 17)",
        x: AVATAR.anchor,
        y: AVATAR.anchor,
        w: AVATAR.duckSize,
        h: AVATAR.duckSize,
      },
    ],
  },
  { id: "free", label: "Free", guides: [] },
];

export function formatOf(id: FormatId): Format {
  return FORMATS.find((f) => f.id === id) ?? (FORMATS.at(-1) as Format);
}

/** The preset matching a size, else the free format. */
export function formatForSize(w: number, h: number): Format {
  return (
    FORMATS.find((f) => f.size !== undefined && f.size === w && f.size === h) ?? formatOf("free")
  );
}
