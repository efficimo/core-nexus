import type { Meta, StoryObj } from "@storybook/react-vite";
import { RefreshFailed } from "./RefreshFailed";

const meta = {
  title: "Core Nexus/Domain/Refresh failed",
  component: RefreshFailed,
  args: { message: "YouTrack answered HTTP 502.", onRetry: () => {} },
} satisfies Meta<typeof RefreshFailed>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sandbox: Story = {};

export const Retrying: Story = { args: { busy: true } };
