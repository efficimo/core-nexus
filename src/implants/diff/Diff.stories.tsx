import type { Meta, StoryObj } from "@storybook/react-vite";
import DiffTool from "./index";

const meta = {
  title: "Core Nexus/Implants/Text Diff",
  component: DiffTool,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "A line diff with a unified diff to copy. Everything runs in the browser.",
      },
    },
  },
} satisfies Meta<typeof DiffTool>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Changes: Story = {
  args: { initialA: "alpha\nbeta\ngamma\ndelta\n", initialB: "alpha\nBETA\ngamma\nepsilon\n" },
};
