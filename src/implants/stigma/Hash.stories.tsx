import type { Meta, StoryObj } from "@storybook/react-vite";
import HashTool from "./index";

const meta = {
  title: "Core Nexus/Implants/Stigma",
  component: HashTool,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "SHA digests by WebCrypto, of a text or a file. Everything runs in the browser.",
      },
    },
  },
} satisfies Meta<typeof HashTool>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EmptyString: Story = {};

export const Text: Story = { args: { initial: "abc" } };
