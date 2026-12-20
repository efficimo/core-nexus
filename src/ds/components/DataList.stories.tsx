import type { Meta, StoryObj } from "@storybook/react-vite";
import { type CSSProperties, useEffect, useState } from "react";
import { Button } from "./Button";
import { type BestiaryEntry, bestiary, type Sighting, sightings } from "./collection/bestiary";
import type { CollectionKey, RowState } from "./collection/VirtualCollection";
import { DataList } from "./DataList";
import { Ledger } from "./Ledger";
import { Frame } from "./primitives/Frame";
import { Inverted } from "./primitives/Inverted";
import { StatusGlyph } from "./status";
import { Tag } from "./Tag";

const ROWS = sightings(10_000);

/**
 * Loads `n` rows after a delay, then reloads on demand: the first load
 * (no row yet: the Loader), then a reload (the rows stay, the hatch runs).
 */
function useLoadCycle(n: number) {
  const [rows, setRows] = useState<Sighting[]>([]);
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    if (!busy) return;
    const timer = window.setTimeout(() => {
      setRows(sightings(n));
      setBusy(false);
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [busy, n]);
  return {
    rows,
    busy,
    reload: () => setBusy(true),
    restart: () => {
      setRows([]);
      setBusy(true);
    },
  };
}

function Item({ s }: { s: Sighting }) {
  return (
    <span className="flex items-center gap-3">
      <StatusGlyph status={s.threat} cell={1} />
      <span className="min-w-0 flex-1 truncate">{s.creature}</span>
      <span className="plabel-sm shrink-0">{s.sector}</span>
    </span>
  );
}

type Args = { selectionMode: "none" | "single" | "multi"; busy: boolean; wave: boolean };

const meta = {
  title: "Design System/Data list",
  args: { selectionMode: "single", busy: false, wave: false },
  argTypes: { selectionMode: { control: "inline-radio", options: ["none", "single", "multi"] } },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

function Demo({ selectionMode, busy, wave }: Args) {
  const [selected, setSelected] = useState<CollectionKey[]>([]);
  const [opened, setOpened] = useState("—");
  return (
    <div className="flex flex-col gap-4" style={{ maxWidth: 520 }}>
      <DataList
        label="Sightings"
        items={ROWS}
        itemKey={(s) => s.id}
        renderItem={(s) => <Item s={s} />}
        selectionMode={selectionMode}
        selected={selected}
        onSelect={setSelected}
        onActivate={(s) => setOpened(s.creature)}
        busy={busy}
        wave={wave}
        height={110}
      />
      <p className="plabel-sm">
        Selected: {selected.length ? selected.slice(0, 5).join(", ") : "—"} · Opened: {opened}
      </p>
    </div>
  );
}

/** 10 000 rows; a listbox: the selection follows the cursor (single). */
export const Selectable: Story = { render: (args) => <Demo {...args} /> };

/** Not selectable: a list; Enter or double-click still opens a row. */
export const Plain: Story = {
  args: { selectionMode: "none" },
  render: (args) => <Demo {...args} />,
};

/**
 * Wave: Enter or a double-click opens a row and plays the action wave on
 * it. Selecting or moving the cursor never does; scrolling stops it.
 */
export const Wave: Story = {
  args: { wave: true },
  render: (args) => <Demo {...args} />,
};

/** First load (the Loader, no empty state), reload (the hatch after the rows), empty. */
export const BusyAndEmpty: Story = {
  render: () => (
    <div className="grid gap-8" style={{ maxWidth: 520 }}>
      <DataList
        label="First load"
        items={[]}
        itemKey={(s: Sighting) => s.id}
        renderItem={(s) => <Item s={s} />}
        busy
        height={50}
      />
      <DataList
        label="Loading more"
        items={sightings(6)}
        itemKey={(s) => s.id}
        renderItem={(s) => <Item s={s} />}
        busy
        height={80}
      />
      <DataList
        label="No sighting"
        items={[]}
        itemKey={(s: Sighting) => s.id}
        renderItem={(s) => <Item s={s} />}
        height={50}
      />
    </div>
  ),
};

/** On a paper surface. */
/** First load, then reload, in sequence. */
export const LoadThenReload: Story = {
  name: "First load, then reload",
  render: () => {
    const { rows, busy, reload, restart } = useLoadCycle(8);
    return (
      <div className="grid gap-4" style={{ maxWidth: 520 }}>
        <div className="flex gap-3">
          <Button size="sm" onClick={reload} disabled={busy}>
            Reload
          </Button>
          <Button size="sm" onClick={restart} disabled={busy}>
            First load again
          </Button>
        </div>
        <DataList
          label="Sightings"
          items={rows}
          itemKey={(s) => s.id}
          renderItem={(s) => <Item s={s} />}
          busy={busy}
          height={70}
        />
      </div>
    );
  },
};

export const OnPaper: Story = {
  render: (args) => (
    <Inverted className="p-6">
      <Demo {...args} />
    </Inverted>
  ),
};

/* ── Cards ──────────────────────────────────────────────────────────── */

const BEASTS = bestiary(2_000);

/** Height of a card row, in --px: the card and the gap under it. */
const CARD_ROW = 46;
const CARD_GAP = 3;

/**
 * Ink and paper swapped for what is inside: a selected card is a paper
 * surface, and everything in it (Ledger bands, tags) follows. Two levels,
 * because a variable cannot be read and set on the same element.
 */
const SWAP_OUTER = { "--swap-ink": "var(--paper)", "--swap-paper": "var(--ink)" } as CSSProperties;
const SWAP_INNER = {
  "--ink": "var(--swap-ink)",
  "--paper": "var(--swap-paper)",
  color: "var(--paper)",
} as CSSProperties;

/** Back to the defaults of a frame for what is nested in one. */
const RESET_FRAME = { "--stroke": "initial", "--fill": "initial" } as CSSProperties;

function BeastCard({ b, state, radius }: { b: BestiaryEntry; state: RowState; radius: number }) {
  const card = (
    <Frame
      radius={radius}
      height={CARD_ROW - CARD_GAP}
      // The keyboard cursor on a card that is not selected: a dotted stroke.
      stroke={state.active && !state.selected ? "dots" : undefined}
      className="flex h-full gap-4 p-4"
      style={state.selected ? SWAP_INNER : undefined}
    >
      {/* The card's --stroke and --fill would leak into the frames inside
          (icon, tags): reset them, so nested frames take their defaults. */}
      <div className="contents" style={RESET_FRAME}>
        {/* Icon slot: a dithered square until the Pixel Forge icons land. */}
        <Frame radius={1} fill="dither-50" className="size-12 shrink-0" aria-hidden="true" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex shrink-0 items-center gap-3">
            <h3 className="min-w-0 flex-1 truncate text-[18px]">{b.name}</h3>
            {b.rank === "BOSS" ? <Tag>BOSS</Tag> : <Tag variant="outline">{b.rank}</Tag>}
          </div>
          <p className="shrink-0 truncate text-[14px]">{b.lore}</p>
          <Ledger
            className="shrink-0 text-[14px]"
            entries={[
              { label: "Menace", value: b.threat },
              { label: "Secteur", value: b.sector },
              { label: "Signal", value: b.signal },
            ]}
          />
        </div>
      </div>
    </Frame>
  );
  return (
    <div
      className="h-full w-full"
      style={{ paddingBottom: `calc(${CARD_GAP} * var(--px))`, ...SWAP_OUTER }}
    >
      {card}
    </div>
  );
}

type CardArgs = {
  radius: number;
  busy: boolean;
  empty: boolean;
  wave: boolean;
  glint: boolean;
  selectionMode: "none" | "single" | "multi";
};

function CardsDemo({ radius, busy, empty, wave, glint, selectionMode }: CardArgs) {
  const [selected, setSelected] = useState<CollectionKey[]>([]);
  const [opened, setOpened] = useState("—");
  return (
    <div className="flex flex-col gap-4" style={{ maxWidth: 560 }}>
      <DataList
        label="Bestiary of Nexus Prime"
        items={empty ? [] : BEASTS}
        itemKey={(b) => b.id}
        rowChrome="none"
        rowHeight={CARD_ROW}
        height={CARD_ROW * 3 + 10}
        renderItem={(b, state) => <BeastCard b={b} state={state} radius={radius} />}
        selectionMode={selectionMode}
        selected={selected}
        onSelect={setSelected}
        onActivate={(b) => setOpened(b.name)}
        busy={busy}
        wave={wave}
        glint={glint}
        empty="The bestiary is empty. For now."
      />
      <p className="plabel-sm">
        {empty ? 0 : BEASTS.length} entries · Selected: {selected.length} · Opened: {opened}
      </p>
    </div>
  );
}

/**
 * A list of cards: DataList with `rowChrome="none"`, each item a Frame that
 * draws its own state (selected: inverted; keyboard cursor: dotted stroke).
 * 2 000 entries of the bestiary, virtual; a fixed row height in --px with a
 * gap under each card. Click or the keyboard select, Enter or a
 * double-click opens. Wave and glint off, as everywhere, unless set here.
 */
export const Cards: StoryObj<CardArgs> = {
  args: {
    radius: 2,
    busy: false,
    empty: false,
    wave: false,
    glint: false,
    selectionMode: "single",
  },
  argTypes: {
    radius: {
      control: { type: "range", min: 0, max: 6, step: 1 },
      description: "Card radius, in --px",
    },
    busy: { description: "Loading more: the busy strip at the end of the list" },
    empty: { description: "No entry: the empty state" },
    wave: { description: "Action wave on the opened card" },
    glint: { description: "Glint on the opened card (top-right corner)" },
    selectionMode: { control: "inline-radio", options: ["none", "single", "multi"] },
  },
  render: (args) => <CardsDemo {...args} />,
};

/** The cards on a paper surface. */
export const CardsOnPaper: StoryObj<CardArgs> = {
  ...Cards,
  name: "Cards on paper",
  render: (args) => (
    <Inverted className="p-6">
      <CardsDemo {...args} />
    </Inverted>
  ),
};
