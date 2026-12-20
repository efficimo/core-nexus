import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactElement, ReactNode } from "react";

const meta = {
  title: "Design System/Tokens",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Swatch({ bg, label }: { bg: string; label: string }): ReactElement {
  return (
    <div className="flex flex-col gap-1">
      <div className="w-16 h-16 shadow-[0_0_0_var(--px)_var(--paper)]" style={{ background: bg }} />
      <span className="text-lg">{label}</span>
    </div>
  );
}

function Row({ title, children }: { title: string; children: ReactNode }): ReactElement {
  return (
    <section className="mb-10">
      <h3 className="font-display text-sm tracking-widest uppercase mb-5">{title}</h3>
      <div className="flex flex-wrap gap-6">{children}</div>
    </section>
  );
}

export const Palette: Story = {
  render: () => (
    <>
      <Row title="Two colors">
        <Swatch bg="var(--ink)" label="--ink" />
        <Swatch bg="var(--paper)" label="--paper" />
      </Row>
      <Row title="Dithers — the only grays">
        <Swatch bg="var(--dither-50)" label="--dither-50" />
        <Swatch bg="var(--dither-25)" label="--dither-25" />
        <Swatch bg="var(--dither-page)" label="--dither-page" />
      </Row>
      <Row title="Disabled — not now (dotted stroke, label in a 50 % dither)">
        <Swatch bg="var(--dots-stroke), var(--ink)" label="--dots-stroke" />
      </Row>
      <Row title="Hatch — locked (blocked by a right or a condition; large elements)">
        <Swatch bg="var(--hatch)" label="--hatch" />
      </Row>
      <Row title="Scanlines — the backdrop of Dialog and Drawer (bricks of dashes in ink, shown on paper)">
        <Swatch bg="var(--scanlines), var(--paper)" label="--scanlines" />
      </Row>
      <Row title="Categorical families">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <Swatch key={i} bg={`var(--cat-${i})`} label={`--cat-${i}`} />
        ))}
      </Row>
      <Row title="Sigil rarity">
        {(["common", "rare", "epic", "legendary"] as const).map((r) => (
          <Swatch key={r} bg={`var(--rarity-${r})`} label={r} />
        ))}
      </Row>
    </>
  ),
};

export const Typographie: Story = {
  name: "Typography",
  render: () => (
    <div className="flex flex-col gap-5">
      <div className="font-display font-bold text-[28px]">SILKSCREEN 700 — Access screen</div>
      <div className="plabel">Silkscreen 400 · titles · labels · buttons</div>
      <div className="font-mono text-[24px]">VT323 — body text, logs, input. Éàçù.</div>
    </div>
  ),
};
