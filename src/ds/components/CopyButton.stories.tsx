import type { Meta, StoryObj } from "@storybook/react-vite";
import { CopyButton } from "./CopyButton";

const meta = {
  title: "Design System/Button/Copy button",
  component: CopyButton,
  args: { text: "NullKrab #0001", label: "Copy" },
  argTypes: { text: { control: "text", description: "Empty: the button is disabled" } },
} satisfies Meta<typeof CopyButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sandbox: Story = {};

/** A text built on click, with its own words. */
export const BuiltOnClick: Story = {
  args: {
    text: () => JSON.stringify({ sector: "Haute-Stack", copiedAt: Date.now() }),
    label: "Copy as JSON",
    copiedLabel: "JSON copied",
  },
};

/** The text cannot be read, or the browser refuses the clipboard: said on the button. */
export const Failed: Story = {
  args: { text: () => Promise.reject(new Error("no text")) },
};

/** Nothing to copy. */
export const Empty: Story = { args: { text: "" } };
