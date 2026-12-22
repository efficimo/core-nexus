import type { Implant } from "@core-nexus/types/implant";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { type ReactElement, useMemo } from "react";
import { DashboardView } from "./DashboardView";
import { ImplantsPanel } from "./ImplantsPanel";
import { MyDirectivesPanel, type MyDirectivesState } from "./MyDirectivesPanel";
import { TodayPanel, type TodayState } from "./TodayPanel";

type Args = { today: TodayState; directives: MyDirectivesState; implants: readonly Implant[] };

const NOOP = () => {};

// The shortcuts are the router's links: a memory router around the page.
function Page({ today, directives, implants }: Args): ReactElement {
  const router = useMemo(
    () =>
      createRouter({
        routeTree: createRootRoute({
          component: () => (
            <DashboardView
              today={<TodayPanel state={today} today="2026-12-22" onOpen={NOOP} onRetry={NOOP} />}
              directives={
                <MyDirectivesPanel
                  state={directives}
                  onOpen={NOOP}
                  onOpenIssue={NOOP}
                  onRetry={NOOP}
                />
              }
              implants={<ImplantsPanel implants={implants} />}
            />
          ),
        }),
        history: createMemoryHistory({ initialEntries: ["/"] }),
      }),
    [today, directives, implants],
  );
  return <RouterProvider router={router} />;
}

// Invented Architects and cards.
const TODAY: TodayState = {
  kind: "ready",
  now: [
    { person: "Ada Kernel", start: "2026-12-21", end: "2026-12-31" },
    { person: "Bran Vertex", start: "2026-12-22", end: "2026-12-22", half: "pm" },
  ],
  next: [
    { person: "Cyra Null", start: "2026-12-24", end: "2027-01-01" },
    { person: "Dax Monolith", start: "2026-12-28", end: "2026-12-28", half: "am" },
  ],
};

const card = (id: number, summary: string) => ({
  id: `2-${id}`,
  idReadable: `NX-${id}`,
  summary,
  fields: {},
});

const column = (id: string, title: string, cards: ReturnType<typeof card>[]) => ({
  id,
  title,
  cards,
});

const DIRECTIVES: MyDirectivesState = {
  kind: "ready",
  boardName: "Ligne Zéro",
  cards: {
    partial: false,
    columns: [
      column("open", "Open", [card(412, "Seal the Faille under the login form")]),
      column("wip", "In progress", [
        card(398, "Hunt the NullKrab in the absence feed, and the two that nest in its cache"),
        card(405, "Compile the Haute-Stack without its warnings"),
      ]),
    ],
  },
};

const implant = (id: string, name: string): Implant => ({
  id,
  name,
  description: `${name}, an Implant.`,
  tags: [],
  authors: [],
});

const IMPLANTS = ["Pixel Forge", "Base64", "JSON", "UUID", "Regex", "Timestamp"].map((n) =>
  implant(n.toLowerCase().replace(" ", "-"), n),
);

const meta = {
  title: "Core Nexus/Dashboard",
  component: Page,
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The page of the morning: who is away today and in the next seven days (among the people Cycles shows), the user's own cards still to do on their YouTrack board, a shortcut to each Implant. A connection that is missing or fails says so in its own panel. Names and cards are invented.",
      },
    },
  },
  args: { today: TODAY, directives: DIRECTIVES, implants: IMPLANTS },
} satisfies Meta<typeof Page>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Morning: Story = {};

/** Everyone here, nothing to do, no Implant. */
export const Quiet: Story = {
  args: {
    today: { kind: "ready", now: [], next: [] },
    directives: { kind: "ready", boardName: "Ligne Zéro", cards: { columns: [], partial: false } },
    implants: [],
  },
};

/** The first visit: nothing is connected yet. */
export const NotConnected: Story = {
  args: { today: { kind: "disconnected" }, directives: { kind: "disconnected" } },
};

/** What was loaded stays; a panel with nothing to show says why. */
export const Failures: Story = {
  args: {
    today: { ...TODAY, failure: "The worker answered 502." },
    directives: { kind: "error", message: "YouTrack answered HTTP 500." },
  },
};

export const Loading: Story = {
  args: { today: { kind: "loading" }, directives: { kind: "loading" } },
};
