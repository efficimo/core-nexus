import type { Meta, StoryObj } from "@storybook/react-vite";
import EncodeTool from "./index";

const meta = {
  title: "Core Nexus/Implants/Base64 & URL",
  component: EncodeTool,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "Base64, base64url and percent-encoding over UTF-8. Everything runs in the browser.",
      },
    },
  },
} satisfies Meta<typeof EncodeTool>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const EncodeBase64: Story = { args: { initial: "Ligne Zéro tient ✓" } };

export const DecodeURL: Story = {
  args: {
    initial: "q%3Dcanard%20%26%20pixel",
    initialCodec: "url-component",
    initialDirection: "decode",
  },
};

export const InvalidBase64: Story = { args: { initial: "abc*", initialDirection: "decode" } };
