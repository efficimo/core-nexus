import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "./Button";
import { type BestiaryEntry, bestiary } from "./collection/bestiary";
import { DataList } from "./DataList";
import { DRAWER_SIDES, Drawer, type DrawerSide } from "./Drawer";
import { Ledger } from "./Ledger";
import { Tag } from "./Tag";

type Args = { side: DrawerSide; size: number; ticks: number };

const meta = {
  title: "Design System/Drawer",
  args: { side: "right", size: 96, ticks: 6 },
  argTypes: {
    side: { control: "inline-radio", options: DRAWER_SIDES },
    size: { control: { type: "range", min: 40, max: 160, step: 4 }, description: "In --px" },
    ticks: { control: { type: "range", min: 2, max: 16, step: 1 }, description: "Slide length" },
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

const LONG = Array.from({ length: 30 }, (_, i) => ({
  label: `Log ${String(i + 1).padStart(2, "0")}`,
  value: i % 3 === 0 ? "breach" : "sealed",
}));

/** Against an edge; title and actions stay, the body scrolls. */
export const Sides: Story = {
  render: ({ size, ticks }) => {
    const [side, setSide] = useState<DrawerSide | null>(null);
    return (
      <div className="flex gap-4">
        {DRAWER_SIDES.map((s) => (
          <Button key={s} onClick={() => setSide(s)}>
            Open {s}
          </Button>
        ))}
        <Drawer
          open={side !== null}
          onOpenChange={(o) => !o && setSide(null)}
          side={side ?? "right"}
          size={side === "bottom" ? 60 : size}
          ticks={ticks}
        >
          <Drawer.Title>Ligne Zéro — logs</Drawer.Title>
          <Drawer.Body>
            <Ledger entries={LONG} />
          </Drawer.Body>
          <Drawer.Actions>
            <Drawer.Close>Close</Drawer.Close>
          </Drawer.Actions>
        </Drawer>
      </div>
    );
  },
};

const BEASTS = bestiary(2_000);

/** A DataList whose activation (Enter, double-click) opens the entry in a Drawer. */
export const FromDataList: Story = {
  name: "From a data list",
  render: ({ side, size, ticks }) => {
    const [open, setOpen] = useState<BestiaryEntry | null>(null);
    return (
      <div style={{ maxWidth: 520 }}>
        <DataList
          label="Bestiary"
          items={BEASTS}
          itemKey={(b) => b.id}
          selectionMode="single"
          height={100}
          onActivate={(b) => setOpen(b)}
          renderItem={(b) => (
            <span className="flex items-center gap-3">
              <span className="min-w-0 flex-1 truncate">{b.name}</span>
              <Tag variant="outline">{b.rank}</Tag>
            </span>
          )}
        />
        <Drawer
          open={open !== null}
          onOpenChange={(o) => !o && setOpen(null)}
          side={side}
          size={size}
          ticks={ticks}
        >
          <Drawer.Title>{open?.name}</Drawer.Title>
          <Drawer.Body className="flex flex-col gap-4">
            <p>{open?.lore}</p>
            <Ledger
              entries={[
                { label: "Rank", value: open?.rank },
                { label: "Threat", value: open?.threat },
                { label: "Sector", value: open?.sector },
                { label: "Signal", value: open?.signal },
              ]}
            />
          </Drawer.Body>
          <Drawer.Actions>
            <Drawer.Close>Close</Drawer.Close>
            <Button onClick={() => setOpen(null)}>Hunt it</Button>
          </Drawer.Actions>
        </Drawer>
      </div>
    );
  },
};
