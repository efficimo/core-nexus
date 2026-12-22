import type { Meta, StoryObj } from "@storybook/react-vite";
import UuidTool from "./index";

const meta = {
  title: "Core Nexus/Implants/Singulid",
  component: UuidTool,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "UUID v4 and v7 batches, and an inspector. Everything runs in the browser.",
      },
    },
  },
} satisfies Meta<typeof UuidTool>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Generator: Story = {};
