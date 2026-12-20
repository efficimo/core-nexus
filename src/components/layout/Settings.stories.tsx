import {
  Button,
  DataGrid,
  type DataGridColumn,
  Dialog,
  Panel,
  type Phosphor,
  PixelStyleProvider,
  Tag,
  ToastRegion,
  toast,
  usePixelStyle,
} from "@core-nexus/ds";
import { getPhosphor, usePhosphor } from "@core-nexus/store/phosphor";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { type ReactElement, useEffect, useState } from "react";
import { useCallback, useGlobals, useEffect as useStoryEffect } from "storybook/preview-api";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

type Row = { id: number; creature: string; sector: string; threat: string };
const ROWS: Row[] = [
  { id: 1, creature: "NullKrab", sector: "Ligne Zéro", threat: "breach" },
  { id: 2, creature: "Loop Mantis", sector: "Haute-Stack", threat: "sealed" },
  { id: 3, creature: "Race Scorpion", sector: "Marée Glitch", threat: "breach" },
  { id: 4, creature: "Cache Beetle", sector: "Essaim Rouge", threat: "sealed" },
  { id: 5, creature: "Deadlock Lobster", sector: "Faille du Deadlock", threat: "watch" },
];
const COLUMNS: DataGridColumn<Row>[] = [
  { key: "id", header: "#", width: 12, align: "end" },
  { key: "creature", header: "Creature" },
  { key: "sector", header: "Sector" },
  { key: "threat", header: "Threat", width: 24 },
];

function Page(): ReactElement {
  const [dialog, setDialog] = useState(false);
  return (
    <div className="flex flex-col gap-6 p-[var(--content-p)]">
      <Panel title="Sightings" flush>
        <DataGrid label="Sightings" items={ROWS} itemKey={(r) => r.id} columns={COLUMNS} />
      </Panel>
      <div className="flex gap-4">
        <Button onClick={() => toast({ title: "Sector sealed", body: "Ligne Zéro holds." })}>
          Toast
        </Button>
        <Button
          onClick={() => toast({ title: "Breach", body: "The Merge Kraken rises.", tone: "error" })}
        >
          Error toast
        </Button>
        <Button onClick={() => setDialog(true)}>Dialog</Button>
      </div>
      <Dialog open={dialog} onOpenChange={setDialog}>
        <Dialog.Title>Recompile the sector?</Dialog.Title>
        <Dialog.Body>The Haute-Stack will go dark for one cycle.</Dialog.Body>
        <Dialog.Actions>
          <Dialog.Close>Cancel</Dialog.Close>
          <Button selected onClick={() => setDialog(false)}>
            Recompile
          </Button>
        </Dialog.Actions>
      </Dialog>
      <ToastRegion />
    </div>
  );
}

/**
 * The app's phosphor drives this story, as AppPixelStyle does in the app:
 * a provider on the stored phosphor (the drawer's choice, faded in dither),
 * and the toolbar kept in step so Storybook's own provider agrees.
 */
function AppPhosphor({ onChange }: { onChange: (p: Phosphor) => void }): ReactElement {
  const [phosphor] = usePhosphor();
  const theme = usePixelStyle();
  useEffect(() => onChange(phosphor), [phosphor, onChange]);
  return (
    <PixelStyleProvider style={{ ...theme, phosphor }}>
      <Shell />
    </PixelStyleProvider>
  );
}

let settingsOpen = false;

function Shell(): ReactElement {
  const root = createRootRoute({
    component: () => (
      <div className="grid [grid-template-columns:var(--sidebar-w)_1fr] [grid-template-rows:var(--topbar-h)_1fr] h-screen overflow-hidden">
        <TopBar
          tags={[{ label: "Dashboard" }]}
          right={<Tag dot="blink">Online</Tag>}
          settingsOpen={settingsOpen}
        />
        <Sidebar />
        <main className="[grid-column:2] [grid-row:2] relative overflow-auto">
          <Page />
        </main>
      </div>
    ),
  });
  const [router] = useState(() =>
    createRouter({
      routeTree: root.addChildren([createRoute({ getParentRoute: () => root, path: "/" })]),
      history: createMemoryHistory({ initialEntries: ["/"] }),
    }),
  );
  return <RouterProvider router={router} />;
}

type Args = { open: boolean };

const meta = {
  title: "Core Nexus/Layout/Settings",
  args: { open: true },
  argTypes: { open: { control: "boolean", description: "Settings drawer open on mount" } },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The Settings drawer of the top bar: the phosphor (White, Green P1, Amber P3, Paper), applied at once in a dither fade of the whole page and kept in localStorage. Shown over the top bar, the sidebar and a page with a DataGrid; the buttons raise a Toast and a Dialog. The toolbar's phosphor follows the drawer's.",
      },
    },
  },
  render: ({ open }) => {
    const [globals, updateGlobals] = useGlobals();
    settingsOpen = open;
    const sync = useCallback(
      (phosphor: Phosphor) => {
        if (globals.phosphor !== phosphor) updateGlobals({ phosphor });
      },
      [globals.phosphor, updateGlobals],
    );
    // The stored phosphor first, so both providers start on it.
    useStoryEffect(() => sync(getPhosphor()), []);
    return <AppPhosphor onChange={sync} />;
  },
} satisfies Meta<Args>;

export default meta;

export const Settings: StoryObj<Args> = {};
