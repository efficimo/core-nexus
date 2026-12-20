import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { Tag } from "../components/Tag";
import {
  applyPixelStyle,
  PHOSPHORS,
  type Phosphor,
  SCANLINES,
  type ScanlineShape,
  scanlines,
} from "./pixel";
import { usePixelStyle } from "./pixelStyle";

const meta = {
  title: "Design System/Scanlines",
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The backdrop of Dialog and Drawer, compared: the former one (lit dashes, in paper) and shapes in ink, which turn off part of the page instead of lighting it. Each cell: a busy page in one phosphor, a paper (inverted) block in it, the backdrop over the left part, a drawer edge on the right.",
      },
    },
  },
} satisfies Meta;

export default meta;

const SHAPES: [string, ScanlineShape][] = [
  ["before · paper 4/2, every 2", { color: "paper", every: 2, dash: [4, 2] }],
  ["ink 4/2, every 2", { color: "ink", every: 2, dash: [4, 2] }],
  ["ink 4/2, every 3 (default)", SCANLINES],
  ["ink 3/3, every 2", { color: "ink", every: 2, dash: [3, 3] }],
  ["ink 3/3, every 3", { color: "ink", every: 3, dash: [3, 3] }],
];

/** One phosphor on this element only (tokens and tiles), as in the Phosphor story. */
function Screen({ phosphor, children }: { phosphor: Phosphor; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const theme = usePixelStyle();
  useLayoutEffect(() => {
    if (ref.current) applyPixelStyle({ ...theme, phosphor }, ref.current);
  }, [theme, phosphor]);
  return (
    <div ref={ref} style={{ background: "var(--ink)", color: "var(--paper)" }}>
      {children}
    </div>
  );
}

/** A busy page: a title, text, a hatch, rows, an inverted block. */
function Page(): ReactNode {
  return (
    <div className="flex flex-col gap-2 p-3 bg-[image:var(--dither-page)]">
      <p className="font-display text-sm uppercase tracking-widest m-0">Ligne Zéro report</p>
      <p className="m-0 text-sm">NullKrab · Ligne Zéro · breach</p>
      <div className="h-6 pframe" style={{ background: "var(--hatch)" }} />
      <div className="pinv p-2 text-sm">Inverted: Loop Mantis</div>
      <div className="flex gap-2">
        <Tag>Rare</Tag>
        <Tag variant="outline">Boss</Tag>
      </div>
    </div>
  );
}

function Cell({ phosphor, shape }: { phosphor: Phosphor; shape: ScanlineShape }) {
  const colors = PHOSPHORS[phosphor];
  return (
    <Screen phosphor={phosphor}>
      <div className="relative grid grid-cols-[1fr_40px] w-[260px]">
        <div className="relative">
          <Page />
          <div className="absolute inset-0" style={{ background: scanlines(colors, shape) }} />
        </div>
        {/* The drawer: its 3 --px edge line, then its ground. */}
        <div
          className="border-l-[calc(var(--px)*3)] border-solid"
          style={{ borderColor: "var(--paper)", background: "var(--ink)" }}
        />
      </div>
    </Screen>
  );
}

export const Compare: StoryObj = {
  render: () => (
    <div className="flex flex-col gap-4 p-4">
      <div className="grid grid-cols-[repeat(5,260px)] gap-4 text-xs">
        {SHAPES.map(([label]) => (
          <span key={label} className="plabel-xs">
            {label}
          </span>
        ))}
      </div>
      {(Object.keys(PHOSPHORS) as Phosphor[]).map((p) => (
        <div key={p} className="grid grid-cols-[repeat(5,260px)] gap-4">
          {SHAPES.map(([label, shape]) => (
            <Cell key={label} phosphor={p} shape={shape} />
          ))}
        </div>
      ))}
    </div>
  ),
};
