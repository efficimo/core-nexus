import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useMemo, useState } from "react";
import { Button } from "./Button";
import { type Sighting, sightings } from "./collection/bestiary";
import type { CollectionKey } from "./collection/VirtualCollection";
import { DATA_GRID_VARIANTS, DataGrid, type DataGridColumn, type DataGridSort } from "./DataGrid";
import { Inverted } from "./primitives/Inverted";
import { STATUS_LABEL, StatusGlyph } from "./status";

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

const COLUMNS: DataGridColumn<Sighting>[] = [
  { key: "id", header: "#", width: 20, align: "end" },
  { key: "creature", header: "Creature" },
  { key: "sector", header: "Sector", width: 60 },
  {
    key: "threat",
    header: "Threat",
    width: 36,
    render: (s) => (
      <span className="inline-flex items-center gap-2">
        <StatusGlyph status={s.threat} cell={1} />
        {STATUS_LABEL[s.threat]}
      </span>
    ),
  },
  { key: "hits", header: "Hits", width: 24, align: "end" },
];

function sortRows(rows: Sighting[], sort: DataGridSort | undefined): Sighting[] {
  if (!sort) return rows;
  const k = sort.key as keyof Sighting;
  const dir = sort.direction === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => (a[k] < b[k] ? -dir : a[k] > b[k] ? dir : 0));
}

type Args = {
  variant: (typeof DATA_GRID_VARIANTS)[number];
  zebra: boolean;
  selectionMode: "none" | "single" | "multi";
  busy: boolean;
  wave: boolean;
};

const meta = {
  title: "Design System/Data grid",
  args: { variant: "terminal", zebra: false, selectionMode: "multi", busy: false, wave: false },
  argTypes: {
    variant: { control: "inline-radio", options: DATA_GRID_VARIANTS },
    selectionMode: { control: "inline-radio", options: ["none", "single", "multi"] },
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

function Demo({ variant, zebra, selectionMode, busy, wave }: Args) {
  const [sort, setSort] = useState<DataGridSort | undefined>({ key: "id", direction: "asc" });
  const [selected, setSelected] = useState<CollectionKey[]>([]);
  const [opened, setOpened] = useState<string>("—");
  const items = useMemo(() => sortRows(ROWS, sort), [sort]);
  return (
    <div className="flex flex-col gap-4" style={{ maxWidth: 880 }}>
      <DataGrid
        label="Sightings"
        items={items}
        itemKey={(s) => s.id}
        columns={COLUMNS}
        sort={sort}
        onSortChange={setSort}
        selectionMode={selectionMode}
        selected={selected}
        onSelect={setSelected}
        onActivate={(s) => setOpened(s.creature)}
        variant={variant}
        zebra={zebra}
        busy={busy}
        wave={wave}
        height={120}
        footer={
          <span className="plabel-sm">
            {items.length.toLocaleString("en")} sightings · {selected.length} selected
          </span>
        }
      />
      <p className="plabel-sm">Opened (Enter or double-click): {opened}</p>
    </div>
  );
}

/** 10 000 rows: sort in the header, multi selection (Shift, Ctrl/Cmd, Ctrl/Cmd+A), Enter to open. */
export const Terminal: Story = { render: (args) => <Demo {...args} /> };

/** Framed: hatched header, dotted column separators, zebra on the page dither. */
export const Framed: Story = {
  args: { variant: "framed", zebra: true, selectionMode: "single" },
  render: (args) => <Demo {...args} />,
};

/**
 * Wave: Enter or a double-click opens a row and plays the action wave on
 * it. Selecting or moving the cursor never does; scrolling stops it.
 */
export const Wave: Story = {
  args: { wave: true, selectionMode: "single" },
  render: (args) => <Demo {...args} />,
};

/** Loading more: the next page arrives when the last row shows (onEndReached). */
export const Busy: Story = {
  render: () => {
    const [rows, setRows] = useState(() => sightings(40));
    const [busy, setBusy] = useState(false);
    return (
      <div style={{ maxWidth: 880 }}>
        <DataGrid
          label="Sightings, paged"
          items={rows}
          itemKey={(s) => s.id}
          columns={COLUMNS}
          busy={busy}
          height={100}
          onEndReached={() => {
            if (rows.length >= 200) return;
            setBusy(true);
            window.setTimeout(() => {
              setRows((r) => [...r, ...sightings(40, r.length)]);
              setBusy(false);
            }, 1200);
          }}
          footer={<span className="plabel-sm">{rows.length} / 200 loaded</span>}
        />
      </div>
    );
  },
};

/**
 * No row, nothing loading: the body under the header is the page dither,
 * icon and label centred, no frame of its own; in both variants.
 */
export const Empty: Story = {
  render: () => (
    <div className="grid gap-8" style={{ maxWidth: 880 }}>
      <DataGrid
        label="No sighting"
        items={[]}
        itemKey={(s: Sighting) => s.id}
        columns={COLUMNS}
        height={50}
      />
      <DataGrid
        label="No sighting, framed"
        items={[]}
        itemKey={(s: Sighting) => s.id}
        columns={COLUMNS}
        variant="framed"
        empty="No sighting in this sector"
        height={50}
      />
    </div>
  ),
};

/**
 * No row yet, the first page loading: the Loader centred on the page dither,
 * where the empty state would be. Never "Nothing to show" while busy.
 */
export const FirstLoad: Story = {
  name: "First load",
  render: () => (
    <div className="grid gap-8" style={{ maxWidth: 880 }}>
      <DataGrid
        label="Loading"
        items={[]}
        itemKey={(s: Sighting) => s.id}
        columns={COLUMNS}
        busy
        height={50}
      />
      <DataGrid
        label="Loading, framed"
        items={[]}
        itemKey={(s: Sighting) => s.id}
        columns={COLUMNS}
        busy
        variant="framed"
        height={50}
      />
    </div>
  ),
};

/**
 * The two loading states in sequence: first load (the Loader), then, once
 * the rows are in, "Reload" keeps them and runs the hatch after them.
 */
export const LoadThenReload: Story = {
  name: "First load, then reload",
  render: () => {
    const { rows, busy, reload, restart } = useLoadCycle(12);
    return (
      <div className="grid gap-4" style={{ maxWidth: 880 }}>
        <div className="flex gap-3">
          <Button size="sm" onClick={reload} disabled={busy}>
            Reload
          </Button>
          <Button size="sm" onClick={restart} disabled={busy}>
            First load again
          </Button>
        </div>
        <DataGrid
          label="Sightings"
          items={rows}
          itemKey={(s) => s.id}
          columns={COLUMNS}
          busy={busy}
          loadingLabel="Loading sightings"
          height={70}
        />
      </div>
    );
  },
};

/** On a paper surface: ink and paper swap, the grid follows. */
export const OnPaper: Story = {
  render: (args) => (
    <Inverted className="p-6">
      <Demo {...args} />
    </Inverted>
  ),
};
