import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CSSProperties } from "react";
import { pixelCursor } from "../components/icons/pixelIcon";

const meta = {
  title: "Design System/Cursors",
  parameters: {
    docs: {
      description: {
        component:
          'Pixel cursors, 16 x 16, from the text grids of `src/ds/assets/cursors/` (`node src/ds/assets/cursors/generate.mjs`). Hover a zone to try one; the toolbar switch "Cursor" compares with the system set.',
      },
    },
  },
} satisfies Meta;

export default meta;

// Source grids, read at build time: the drawing below is the grid itself.
const GRIDS = import.meta.glob("../assets/cursors/*.txt", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

type Cursor = { name: string; hotspot: [number, number]; rows: string[]; uses: string };

const USES: Record<string, string> = {
  default: "Everywhere",
  pointer: "Button, link, clickable row",
  text: "Input",
  "not-allowed": "Disabled, locked",
  progress: "Busy (scrolling hatch)",
  grab: "Draggable",
  grabbing: "Dragging",
  crosshair: "Drawing on a grid",
};

const ORDER = Object.keys(USES);

// Read by pixelCursor(), the parser and the checks of the cursor files,
// then folded back into one grid of three states (ink over paper).
function parse(path: string, src: string): Cursor {
  const name = path.split("/").pop()?.replace(".txt", "") ?? path;
  const { hotspot, ink, paper } = pixelCursor(src);
  const rows = ink.rows.map((r, y) =>
    [...r].map((c, x) => (c === "#" ? "#" : paper.rows[y]?.[x] === "#" ? "o" : ".")).join(""),
  );
  return { name, hotspot: [hotspot[0], hotspot[1]], rows, uses: USES[name] ?? "" };
}

const CURSORS = Object.entries(GRIDS)
  .map(([path, src]) => parse(path, src))
  .sort((a, b) => ORDER.indexOf(a.name) - ORDER.indexOf(b.name));

const ZOOM = 8;
const FILL: Record<string, string | undefined> = { "#": "var(--ink)", o: "var(--paper)" };

/** The grid at x8 on a solid ground (ink or paper), hotspot framed. */
function Drawing({ cursor, ground }: { cursor: Cursor; ground: "ink" | "paper" }) {
  const [hx, hy] = cursor.hotspot;
  return (
    <div
      className="relative shrink-0"
      style={{
        width: 16 * ZOOM,
        height: 16 * ZOOM,
        // Transparent cells show the ground: on ink the paper outline must
        // carry the shape, on paper the ink one.
        background: `var(--${ground})`,
        boxShadow: "0 0 0 var(--px) var(--paper)",
      }}
    >
      {cursor.rows.map((row, y) =>
        [...row].map((c, x) =>
          FILL[c] ? (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed grid cells
              key={`${x}-${y}`}
              className="absolute"
              style={{
                left: x * ZOOM,
                top: y * ZOOM,
                width: ZOOM,
                height: ZOOM,
                background: FILL[c],
              }}
            />
          ) : null,
        ),
      )}
      {/* Hotspot: a frame in difference mode, readable on any pixel. */}
      <span
        aria-hidden="true"
        className="absolute mix-blend-difference"
        style={{
          left: hx * ZOOM - 2,
          top: hy * ZOOM - 2,
          width: ZOOM + 4,
          height: ZOOM + 4,
          boxShadow: "inset 0 0 0 2px var(--paper)",
        }}
      />
    </div>
  );
}

function Zone({ cursor, tone }: { cursor: Cursor; tone: "ink" | "paper" }) {
  return (
    <div
      className={`flex-1 h-full flex items-center justify-center font-display text-[10px] uppercase tracking-widest ${
        tone === "paper" ? "bg-paper text-ink" : "bg-ink text-paper"
      }`}
      style={{ cursor: `var(--cursor-${cursor.name})` } as CSSProperties}
    >
      Hover · {tone}
    </div>
  );
}

export const All: StoryObj = {
  name: "Cursors",
  render: () => (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(640px,1fr))] gap-8">
      {CURSORS.map((c) => (
        <div key={c.name} className="pframe flex gap-4 p-4 items-stretch">
          <Drawing cursor={c} ground="ink" />
          <Drawing cursor={c} ground="paper" />
          <div className="flex flex-col gap-2 flex-1 min-w-0">
            <div className="plabel">{c.name}</div>
            <div className="text-[16px] opacity-55">
              {c.uses} · hotspot {c.hotspot.join(" ")}
            </div>
            <div className="flex flex-1 min-h-16 shadow-[0_0_0_var(--px)_var(--paper)]">
              <Zone cursor={c} tone="ink" />
              <Zone cursor={c} tone="paper" />
            </div>
          </div>
        </div>
      ))}
    </div>
  ),
};
