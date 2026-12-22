import type { Agile, Board, Card } from "@core-nexus/integrations/youtrack";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { type DirectivesState, DirectivesView } from "./DirectivesView";
import { YouTrackDisconnectDialog } from "./YouTrackDisconnectDialog";
import { YouTrackSettingsDrawer } from "./YouTrackSettingsDrawer";

const meta = {
  title: "Core Nexus/Directives",
  component: DirectivesView,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The Directives page: a selector of the starred YouTrack boards (top left), the chosen board as YouTrack shows it (its columns, its swimlanes, its cards), the connection's actions (top right); or the state of the connection. The data here are made up: no request leaves Storybook.",
      },
    },
  },
  args: {
    onConnect: () => {},
    onReconnect: () => {},
    onRetry: () => {},
    onDisconnect: () => {},
    onSignInAgain: () => {},
  },
  decorators: [(Story) => <div className="p-6">{Story()}</div>],
} satisfies Meta<typeof DirectivesView>;

export default meta;
type Story = StoryObj<typeof meta>;

const agile = (id: string, name: string): Agile => ({ id, name, favorite: true, projects: [] });
const FAVORITES = [
  agile("a1", "👾 Algorithme Fractal — Exécution"),
  agile("a2", "👾 Table Holographique"),
  agile("a3", "🏗️ Citadelle de Compilation"),
];

let n = 100;
const card = (summary: string, fields: Record<string, string>): Card => {
  n += 1;
  return { id: `2-${n}`, idReadable: `nx-${n}`, summary, fields };
};
const dev = (who?: string) => ({
  Type: "Dev Unit",
  Priority: "Normal",
  ...(who ? { Assignee: who } : {}),
});

const BOARD: Board = {
  columns: [
    { id: "open", title: "Open", collapsed: false, resolved: false },
    { id: "info", title: "Needs information", collapsed: true, resolved: false },
    { id: "progress", title: "In Progress", collapsed: false, resolved: false },
    { id: "review", title: "To Review", collapsed: false, resolved: false },
    { id: "test", title: "To Test", collapsed: false, resolved: false },
  ],
  lanes: [
    {
      id: "l1",
      issueId: "nx-1",
      title: "🧭 [LIGNE ZÉRO - DÉFENSE] Bastion : tenir la brèche du Deadlock",
      collapsed: false,
      cells: {
        open: {
          count: 2,
          cards: [
            card("Cartographier les verrous croisés de la Faille", dev()),
            card("Sonde de latence sur la Haute-Stack", dev("Ada")),
          ],
        },
        info: { count: 1, cards: [] },
        progress: { count: 1, cards: [card("Compiler la Lame Fractale v2", dev("Ada"))] },
        review: {
          count: 4,
          cards: [
            card("Purger le NullKrab du cache d'entrée", { ...dev("Lin"), Type: "Technical" }),
          ],
        },
        test: { count: 0, cards: [] },
      },
    },
    {
      id: "l2",
      issueId: "nx-2",
      title: "🚢🔬 [PRODUCTION + STAGING] Retours post-livraison",
      collapsed: false,
      cells: {
        open: { count: 0, cards: [] },
        progress: { count: 0, cards: [] },
        review: { count: 0, cards: [] },
        test: {
          count: 2,
          cards: [
            card("Le Merge Kraken réapparaît après rollback", dev()),
            card("Heisenbug sur la synchro du Nœud ∞", dev("Lin")),
          ],
        },
      },
    },
    {
      id: "l3",
      issueId: "nx-3",
      title: "🛄 [ARCHIVES] Lane repliée par le board",
      collapsed: true,
      cells: { open: { count: 3, cards: [] } },
    },
    {
      id: "l4",
      issueId: "nx-4",
      title: "🧊 [VEILLE] Lane sans ticket",
      collapsed: false,
      cells: { open: { count: 0, cards: [] }, progress: { count: 0, cards: [] } },
    },
  ],
};

const INSTANCE = { youtrackUrl: "https://youtrack.example.com", clientId: "core-nexus" };

const connected = (
  board: Extract<DirectivesState, { kind: "connected" }>["board"],
): DirectivesState => ({
  kind: "connected",
  favorites: FAVORITES,
  selectedId: "a1",
  instance: INSTANCE,
  board,
});

export const BoardStory: Story = {
  name: "Board",
  args: { state: connected({ status: "ready", board: BOARD }) },
  render: function Render(args) {
    const [fields, setFields] = useState<string[]>(["Type", "Assignee", "Merge request URL"]);
    const [opened, setOpened] = useState<Card | null>(null);
    const [dialogFields, setDialogFields] = useState<string[] | null>(null);
    const [selected, setSelected] = useState("a1");
    const state =
      args.state.kind === "connected" ? { ...args.state, selectedId: selected } : args.state;
    return (
      <DirectivesView
        {...args}
        state={state}
        onSelectBoard={setSelected}
        cardFields={fields}
        onCardFieldsChange={setFields}
        dialogFields={dialogFields}
        onDialogFieldsChange={setDialogFields}
        live="live"
        onOpenIssue={setOpened}
        issue={
          opened
            ? { status: "loading", idReadable: opened.idReadable, summary: opened.summary }
            : undefined
        }
        onCloseIssue={() => setOpened(null)}
      />
    );
  },
};

/** Each step of the demo: a new version of the board, as a live event would bring it. */
function step(board: Board, i: number): Board {
  const lanes = structuredClone(board.lanes);
  const [bastion] = lanes;
  if (!bastion) return board;
  const cells = bastion.cells;
  const take = (col: string) => cells[col]?.cards.shift();
  const put = (col: string, c: Card) => {
    cells[col] = cells[col] ?? { cards: [], count: 0 };
    cells[col].cards.push(c);
  };
  switch (i % 4) {
    case 0: {
      // A card moves from Open to In Progress.
      const c = take("open");
      if (c) put("progress", c);
      break;
    }
    case 1: {
      // A card changes: its assignee.
      const c = cells.progress?.cards[0];
      if (c) c.fields = { ...c.fields, Assignee: c.fields.Assignee === "Lin" ? "Ada" : "Lin" };
      break;
    }
    case 2:
      // A new card.
      put("open", card("Bug détecté dans la Marée Glitch", dev()));
      break;
    case 3: {
      // A card is done: it leaves the board.
      take("progress");
      break;
    }
  }
  for (const lane of lanes)
    for (const cell of Object.values(lane.cells))
      cell.count = Math.max(cell.count, cell.cards.length);
  return { ...board, lanes };
}

/** Live reconciliation: every 2.5 s a card moves, changes, appears or leaves; only it switches on or off. */
export const BoardLive: Story = {
  args: { state: connected({ status: "ready", board: BOARD }) },
  render: function Render(args) {
    const [board, setBoard] = useState(BOARD);
    useEffect(() => {
      let i = 0;
      const t = setInterval(() => setBoard((b) => step(b, i++)), 2500);
      return () => clearInterval(t);
    }, []);
    return <DirectivesView {...args} state={connected({ status: "ready", board })} live="live" />;
  },
};

export const BoardLoading: Story = { args: { state: connected({ status: "loading" }) } };

export const BoardFailed: Story = {
  args: { state: connected({ status: "error", message: "YouTrack answered HTTP 404." }) },
};

/** A refresh failed: the board stays, the failure is said over it. */
export const RefreshFailed: Story = {
  args: {
    state: {
      ...connected({ status: "ready", board: BOARD }),
      failure: "YouTrack answered HTTP 502.",
    } as DirectivesState,
  },
};

export const NoStarredBoard: Story = {
  args: { state: { kind: "connected", favorites: [], instance: INSTANCE } },
};

export const NotConnected: Story = { args: { state: { kind: "disconnected" } } };

export const Loading: Story = {
  args: { state: { kind: "loading", label: "Connecting YouTrack" } },
};

export const Unreachable: Story = {
  args: {
    state: {
      kind: "error",
      message:
        "YouTrack cannot be reached: network, or this origin is missing from YouTrack's Resource Sharing.",
    },
  },
};

export const Revoked: Story = {
  args: {
    state: {
      kind: "disconnected",
      error: "The YouTrack session has expired or was revoked: connect again.",
    },
  },
};

export const Locked: Story = { args: { state: { kind: "locked" } } };

/** "Disconnect YouTrack" asks first: tone danger, the focus on Cancel. */
/** "YouTrack settings": the instance, its configuration to keep, Reconnect, Disconnect. */
export const YouTrackSettings: Story = {
  args: { state: connected({ status: "ready", board: BOARD }) },
  render: (args) => (
    <>
      <DirectivesView {...args} />
      <YouTrackSettingsDrawer
        open
        onOpenChange={() => {}}
        instance={{ youtrackUrl: "https://youtrack.example.com", clientId: "core-nexus" }}
      />
    </>
  ),
};

export const ConfirmDisconnect: Story = {
  args: { state: connected({ status: "ready", board: BOARD }) },
  render: (args) => (
    <>
      <DirectivesView {...args} />
      <YouTrackDisconnectDialog open onOpenChange={() => {}} onConfirm={() => {}} />
    </>
  ),
};
