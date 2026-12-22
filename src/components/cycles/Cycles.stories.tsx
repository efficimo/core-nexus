import { toast } from "@core-nexus/ds";
import type { Absence, Teams } from "@core-nexus/integrations/payfit";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { CyclesView } from "./CyclesView";
import { WorkerConnectDialog } from "./WorkerConnectDialog";
import { WorkerDisconnectDialog } from "./WorkerDisconnectDialog";

// Invented Architects: the real feed only comes from the worker, with its token.
const PEOPLE = ["Ada Kernel", "Bran Vertex", "Cyra Null", "Dax Monolith", "Eon Patterniste"];

const ABSENCES: Absence[] = [
  { uid: "1", person: "Ada Kernel", start: "2026-12-21", end: "2026-12-31" },
  {
    uid: "2",
    person: "Bran Vertex",
    start: "2026-12-23",
    end: "2026-12-23",
    startHalf: "pm",
    endHalf: "pm",
  },
  { uid: "3", person: "Cyra Null", start: "2026-12-24", end: "2027-01-02" },
  { uid: "4", person: "Dax Monolith", start: "2026-12-14", end: "2026-12-15" },
  {
    uid: "5",
    person: "Eon Patterniste",
    start: "2027-01-05",
    end: "2027-01-05",
    startHalf: "am",
    endHalf: "am",
  },
  { uid: "6", person: "Bran Vertex", start: "2027-02-09", end: "2027-02-13" },
];

const TEAMS: Teams = {
  kernel: ["Ada Kernel", "Cyra Null"],
  vertex: ["Bran Vertex", "Dax Monolith", "Fen Latecomer"],
};

const meta = {
  title: "Core Nexus/Cycles",
  component: CyclesView,
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The team's absences (the PayFit feed, through the payfit-ics-filter worker), month after month in one endless scrolling calendar (virtualised by month), opened on today's month, Today brings it back: a solid band for a day away, an outlined one, AM or PM, for half a day. Its actions are the cards of a dock on the right edge: Today, Users (who is shown, by team or by person, kept on this machine), Teams (with the admin token: each team edited, a new one), ICS link (the calendar-app subscription of what is shown), and the worker connection. The names here are invented.",
      },
    },
  },
  args: {
    today: "2026-12-21",
    shown: null,
    state: {
      kind: "connected",
      people: PEOPLE,
      absences: ABSENCES,
      workerUrl: "https://worker.example.dev",
      teams: TEAMS,
    },
  },
  render: function Render(args) {
    const [shown, setShown] = useState(args.shown);
    return (
      <CyclesView
        {...args}
        shown={shown}
        onShownChange={setShown}
        onDisconnect={() => {}}
        onReconnect={() => {}}
        onRetry={() => {}}
        subscription={
          shown?.length === 0
            ? null
            : {
                summary: "The team kernel: the link follows their changes.",
                defaultName: "Absences kernel",
              }
        }
        onCopySubscription={async (name) => {
          toast({ title: "ICS link copied", body: name, tone: "success" });
        }}
        onSaveTeam={async (id) => {
          await new Promise((r) => setTimeout(r, 400));
          if (id === "refused") throw new Error("The worker refused the admin token.");
        }}
        onDeleteTeam={async () => {}}
      />
    );
  },
} satisfies Meta<typeof CyclesView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Connected: Story = {};

export const SomeShown: Story = { args: { shown: ["Ada Kernel", "Bran Vertex"] } };

/** With the admin token: a Teams card, whose drawer edits each team and adds one. */
export const Admin: Story = {
  args: {
    state: {
      kind: "connected",
      people: PEOPLE,
      absences: ABSENCES,
      workerUrl: "https://worker.example.dev",
      teams: TEAMS,
      admin: true,
    },
  },
};

/** Months being fetched: the loader in the header of the calendar. */
export const Refreshing: Story = {
  args: {
    state: {
      kind: "connected",
      people: PEOPLE,
      absences: ABSENCES,
      teams: TEAMS,
      refreshing: true,
    },
  },
};

/** Some months could not be fetched, others are on their way: neither reads as "no one is away". */
export const MonthsMissing: Story = {
  args: {
    state: {
      kind: "connected",
      people: PEOPLE,
      absences: ABSENCES,
      coverage: { loaded: ["2026-10"], failed: ["2027-01"] },
      failure: "The worker answered 502.",
    },
  },
};

export const LoadFailed: Story = {
  args: { state: { kind: "error", message: "The worker answered 502." } },
};

export const NoOneShown: Story = { args: { shown: [] } };

export const Disconnected: Story = { args: { state: { kind: "disconnected" } } };

export const TokenRefused: Story = {
  args: {
    state: {
      kind: "disconnected",
      error: "The worker refused the token: copy it again from the Vault.",
    },
  },
};

export const Locked: Story = { args: { state: { kind: "locked" } } };

export const Loading: Story = { args: { state: { kind: "loading" } } };

export const ConnectDialog: Story = {
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <div className="flex flex-col gap-3">
        <button type="button" className="pband self-start" onClick={() => setOpen(true)}>
          Open
        </button>
        <WorkerConnectDialog
          open={open}
          onOpenChange={setOpen}
          workerUrl={null}
          onSubmit={() => setOpen(false)}
        />
      </div>
    );
  },
};

/** "Disconnect" asks first, as for YouTrack. */
export const ConfirmDisconnect: Story = {
  render: () => <WorkerDisconnectDialog open onOpenChange={() => {}} onConfirm={() => {}} />,
};
