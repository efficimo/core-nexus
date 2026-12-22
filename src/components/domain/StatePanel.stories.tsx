import { CyclesIcon } from "@core-nexus/components/icons/navIcons";
import { Button } from "@core-nexus/ds";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { StatePanel } from "./StatePanel";

const meta = {
  title: "Core Nexus/Domain/State panel",
  component: StatePanel,
  args: { title: "Cycles", icon: <CyclesIcon />, label: "No one is shown" },
} satisfies Meta<typeof StatePanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithAction: Story = { args: { children: <Button>Choose people</Button> } };

export const Failed: Story = {
  args: {
    label: "The absences could not be loaded",
    error: true,
    text: "The worker cannot be reached: network, or this origin is not allowed (CORS).",
    children: (
      <>
        <Button>Retry</Button>
        <Button variant="ghost">Change the connection</Button>
      </>
    ),
  },
};
