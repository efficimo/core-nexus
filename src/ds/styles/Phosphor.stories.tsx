import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { Button } from "../components/Button";
import type { CollectionKey } from "../components/collection/VirtualCollection";
import { DataGrid, type DataGridColumn } from "../components/DataGrid";
import { Panel } from "../components/Panel";
import { Tabs } from "../components/Tabs";
import { Tag } from "../components/Tag";
import { applyPixelStyle, PHOSPHORS, type Phosphor } from "./pixel";
import { usePixelStyle } from "./pixelStyle";

const meta = {
  title: "Design System/Phosphor",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/**
 * One phosphor on a part of the page: the same settings as the toolbar, with
 * another ink and paper, set on this element only (tokens and hatch tiles).
 */
function Screen({ phosphor, children }: { phosphor: Phosphor; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const theme = usePixelStyle();
  useLayoutEffect(() => {
    if (ref.current) applyPixelStyle({ ...theme, phosphor }, ref.current);
  }, [theme, phosphor]);
  return (
    <div
      ref={ref}
      className="flex min-w-0 flex-col gap-4 p-5"
      style={{ background: "var(--ink)", color: "var(--paper)" }}
    >
      <p className="font-display text-xs uppercase tracking-widest">
        {phosphor} · {PHOSPHORS[phosphor].paper} on {PHOSPHORS[phosphor].ink}
      </p>
      {children}
    </div>
  );
}

type Row = { id: number; creature: string; sector: string };
const ROWS: Row[] = [
  { id: 1, creature: "NullKrab", sector: "Ligne Zéro" },
  { id: 2, creature: "Loop Mantis", sector: "Haute-Stack" },
  { id: 3, creature: "Race Scorpion", sector: "Marée Glitch" },
];
const COLUMNS: DataGridColumn<Row>[] = [
  { key: "id", header: "#", width: 12, align: "end" },
  { key: "creature", header: "Creature" },
  { key: "sector", header: "Sector", width: 40 },
];

function Specimen() {
  const [tab, setTab] = useState("dossier");
  const [selected, setSelected] = useState<CollectionKey[]>([2]);
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Button wave>Deploy</Button>
        <Button>Compile</Button>
        <Button disabled>Later</Button>
        <Button locked>Sealed</Button>
      </div>
      <Tabs value={tab} onValueChange={setTab}>
        <Tabs.List label="Bug file">
          <Tabs.Tab value="dossier">Dossier</Tabs.Tab>
          <Tabs.Tab value="alerts" badge={<Tag status="error">3</Tag>}>
            Alerts
          </Tabs.Tab>
          <Tabs.Tab value="count" badge={12}>
            Sightings
          </Tabs.Tab>
        </Tabs.List>
      </Tabs>
      <Panel title="Breach" status="error">
        The Merge Kraken broke through.
      </Panel>
      <DataGrid
        label="Sightings"
        items={ROWS}
        itemKey={(r) => r.id}
        columns={COLUMNS}
        selectionMode="multi"
        selected={selected}
        onSelect={setSelected}
        height={40}
      />
    </>
  );
}

/** The same screen in the four phosphors, one bit each. */
export const FourInks: Story = {
  name: "Four inks",
  render: () => (
    <div className="grid grid-cols-2">
      {(Object.keys(PHOSPHORS) as Phosphor[]).map((p) => (
        <Screen key={p} phosphor={p}>
          <Specimen />
        </Screen>
      ))}
    </div>
  ),
};
