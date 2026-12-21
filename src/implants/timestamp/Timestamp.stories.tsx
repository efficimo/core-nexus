import type { Meta, StoryObj } from "@storybook/react-vite";
import TimestampTool from "./index";

const meta = {
  title: "Core Nexus/Implants/Timestamp",
  component: TimestampTool,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "Unix timestamps and date texts, in any zone. Everything runs in the browser.",
      },
    },
  },
} satisfies Meta<typeof TimestampTool>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Seconds: Story = { args: { initial: "1709283600" } };

export const ISODate: Story = { args: { initial: "2024-07-01T02:00:00+02:00" } };

export const Invalid: Story = { args: { initial: "next tuesday" } };
