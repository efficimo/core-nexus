import type { Meta, StoryObj } from "@storybook/react-vite";
import CaseTool from "./index";

const meta = {
  title: "Core Nexus/Implants/Case Converter",
  component: CaseTool,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Every naming convention of a text, line by line. Everything runs in the browser.",
      },
    },
  },
} satisfies Meta<typeof CaseTool>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Identifiers: Story = { args: { initial: "XMLHttpRequest\nuser_id\nfirst name" } };
