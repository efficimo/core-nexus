import type { IssueDetail } from "@core-nexus/integrations/youtrack";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { IssueDialog, type IssueState } from "./IssueDialog";

const ISSUE: IssueDetail = {
  id: "2-101",
  idReadable: "NX-101",
  summary:
    "Cartographier les verrous croisés de la Faille du Deadlock avant la prochaine compilation",
  description:
    "Le Grand Deadlock gagne du terrain sur la Ligne Zéro.\n\n- Relever chaque verrou tenu par deux Algorithmes à la fois.\n- Noter l'ordre d'acquisition observé.\n\nSans cette carte, la Citadelle de Compilation reste figée.",
  project: "Nexus Prime",
  reporter: "Maître-Patterniste Ada",
  created: Date.UTC(2026, 11, 14, 9, 30),
  updated: Date.UTC(2026, 11, 19, 17, 5),
  resolved: false,
  tags: ["ligne-zero"],
  fields: [
    { name: "State", value: "In Progress", url: false },
    { name: "Type", value: "Dev Unit", url: false },
    { name: "Priority", value: "Critical", url: false },
    { name: "Assignee", value: "Lin", url: false },
    { name: "Equipes", value: "👾 Pixels Architects", url: false },
    { name: "Due Date", value: "2026-12-24", url: false },
    {
      name: "Merge request URL",
      value: "https://git.example/nexus/core/-/merge_requests/42",
      url: true,
    },
  ],
  parent: {
    idReadable: "NX-1",
    summary: "[LIGNE ZÉRO - DÉFENSE] Bastion : tenir la brèche du Deadlock",
    resolved: false,
  },
  subtasks: [
    { idReadable: "NX-110", summary: "Verrous du secteur Haute-Stack", resolved: true },
    { idReadable: "NX-111", summary: "Verrous de la Cathédrale des Lignes", resolved: false },
  ],
  links: [
    {
      label: "depends on",
      issues: [
        { idReadable: "NX-104", summary: "Purger le NullKrab du cache d'entrée", resolved: false },
      ],
    },
  ],
  comments: [
    {
      id: "c1",
      author: "Lin",
      created: Date.UTC(2026, 11, 18, 11, 0),
      text: "Deux verrous relevés côté Haute-Stack.\nLe troisième se déplace dès qu'on l'observe : un Phantom Ant ?",
    },
  ],
};

const meta = {
  title: "Core Nexus/Directives/Issue dialog",
  component: IssueDialog,
  parameters: {
    docs: {
      description: {
        component:
          "The full issue behind a board card, opened by a click on it: story, description (plain text, no HTML from the API), fields, subtasks, links, comments. Read only; Open in YouTrack to change it.",
      },
    },
  },
  args: {
    state: { status: "ready", issue: ISSUE },
    onClose: () => {},
    youtrackUrl: "https://youtrack.example.com",
  },
  render: function Render(args) {
    const [state, setState] = useState<IssueState | undefined>(args.state);
    return (
      <div className="flex flex-col gap-3">
        <button type="button" className="pband self-start" onClick={() => setState(args.state)}>
          Open
        </button>
        <IssueDialog {...args} state={state} onClose={() => setState(undefined)} />
      </div>
    );
  },
} satisfies Meta<typeof IssueDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};

/** The board settings chose the fields on the right, and their order. */
export const ChosenFields: Story = {
  args: { fields: ["Assignee", "Priority", "Merge request URL"] },
};

export const Loading: Story = {
  args: { state: { status: "loading", idReadable: "NX-101", summary: ISSUE.summary } },
};

export const Failed: Story = {
  args: {
    state: {
      status: "error",
      idReadable: "NX-101",
      summary: ISSUE.summary,
      message: "YouTrack answered HTTP 404.",
    },
  },
};

export const Bare: Story = {
  args: {
    state: {
      status: "ready",
      issue: {
        ...ISSUE,
        description: "",
        fields: ISSUE.fields.slice(0, 2),
        parent: undefined,
        subtasks: [],
        links: [],
        comments: [],
        tags: [],
      },
    },
  },
};
