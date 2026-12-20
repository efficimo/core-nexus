import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { ConnectDialog } from "./ConnectDialog";

const meta = {
  title: "Core Nexus/Directives/Connect dialog",
  component: ConnectDialog,
  parameters: {
    docs: {
      description: {
        component:
          "Connect YouTrack: the instance by a form (URL, OAuth client ID) or by a JSON ({ version: 1, youtrackUrl, clientId, hubUrl? }), pasted. The same schema checks both; a JSON with any other field (a token, a secret) is refused. Nothing leaves Storybook: Connect only logs.",
      },
    },
  },
  args: { open: true, onOpenChange: () => {}, initial: null, onSubmit: () => {} },
  render: function Render(args) {
    const [open, setOpen] = useState(true);
    const [sent, setSent] = useState("");
    return (
      <div className="flex flex-col gap-3">
        <button type="button" className="pband self-start" onClick={() => setOpen(true)}>
          Open
        </button>
        {sent && <pre className="text-[14px]">{sent}</pre>}
        <ConnectDialog
          {...args}
          open={open}
          onOpenChange={setOpen}
          onSubmit={(c) => setSent(JSON.stringify(c))}
        />
      </div>
    );
  },
} satisfies Meta<typeof ConnectDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FirstConnection: Story = {};

export const Prefilled: Story = {
  args: { initial: { youtrackUrl: "https://youtrack.example.com", clientId: "core-nexus" } },
};

export const Json: Story = { args: { defaultMode: "json" } };

export const JsonPrefilled: Story = {
  args: {
    defaultMode: "json",
    initial: { youtrackUrl: "https://youtrack.example.com", clientId: "core-nexus" },
  },
};

export const Unreachable: Story = {
  args: {
    initial: { youtrackUrl: "https://youtrack.example.com", clientId: "core-nexus" },
    error:
      "https://youtrack.example.com does not answer, or blocks this origin: add http://localhost:6006 to YouTrack's Resource Sharing.",
  },
};
