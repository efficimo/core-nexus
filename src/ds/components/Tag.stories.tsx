import type { Meta, StoryObj } from "@storybook/react-vite";
import { Fragment } from "react";
import { Badge } from "./Badge";
import { StatusDot } from "./StatusDot";
import { Tag } from "./Tag";

const meta = {
  title: "5 Tag",
  component: Tag,
  args: { children: "v1.0", tone: "solid", dot: false },
  argTypes: {
    tone: { control: "inline-radio", options: ["solid", "outline"] },
    dot: {
      control: "inline-radio",
      options: [false, true, "blink"],
      description: "Status dot; blink: slow (--blink-slow-ticks), the dot only",
    },
    radius: {
      control: { type: "range", min: 0, max: 6, step: 1 },
      description: "Unset: follows the toolbar radius. Capped at 2 by the tag height",
    },
  },
} satisfies Meta<typeof Tag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sandbox: Story = {};

export const Tags: Story = {
  render: () => (
    <div className="flex gap-4 items-center">
      <Tag>v1.0</Tag>
      <Tag dot="blink">Online</Tag>
      <Tag tone="outline">Draft</Tag>
    </div>
  ),
};

export const Radii: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="grid grid-cols-[auto_repeat(4,auto)] gap-x-4 gap-y-4 items-center justify-start">
      {[0, 1, 2, 6].map((r) => (
        <Fragment key={r}>
          <span className="text-lg whitespace-nowrap">
            r = {r}
            {r > 2 ? " → 2" : ""}
          </span>
          <Tag radius={r}>v1.0</Tag>
          <Tag radius={r}>A</Tag>
          <Tag tone="outline" radius={r}>
            Draft
          </Tag>
          <Tag tone="outline" radius={r}>
            A
          </Tag>
        </Fragment>
      ))}
    </div>
  ),
};

export const Badges: Story = {
  render: () => (
    <div className="flex gap-4 items-center flex-wrap">
      {(["default", "accent", "connected", "error", "warn", "purple"] as const).map((v) => (
        <Badge key={v} variant={v}>
          {v}
        </Badge>
      ))}
    </div>
  ),
};

export const Statuses: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <StatusDot status="connected" label="System active" />
      <StatusDot status="error" label="Breach detected" />
      <StatusDot status="warn" label="Latency" />
      <StatusDot status="disconnected" label="Offline" />
    </div>
  ),
};
