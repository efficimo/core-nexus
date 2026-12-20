import type { Meta, StoryObj } from "@storybook/react-vite";
import { Fragment, useState } from "react";
import { StatusDot } from "./StatusDot";
import { STATUS_LABEL, STATUSES } from "./status";
import { TAG_VARIANTS, Tag } from "./Tag";
import { TagEditor } from "./TagEditor";

const meta = {
  title: "Design System/Tag",
  component: Tag,
  args: { children: "v1.0", variant: "solid", dot: false },
  argTypes: {
    variant: { control: "inline-radio", options: TAG_VARIANTS },
    status: {
      control: "inline-radio",
      options: [undefined, ...STATUSES],
      description: "State sign before the label (pixel glyph)",
    },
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
      <Tag variant="outline">Draft</Tag>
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
          <Tag variant="outline" radius={r}>
            Draft
          </Tag>
          <Tag variant="outline" radius={r}>
            A
          </Tag>
        </Fragment>
      ))}
    </div>
  ),
};

/** States: the sign is the meaning, the variant only the weight. */
export const Statuses: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex flex-col gap-6">
      {TAG_VARIANTS.map((variant) => (
        <div key={variant} className="flex gap-4 items-center flex-wrap">
          {STATUSES.map((status) => (
            <Tag key={status} variant={variant} status={status}>
              {STATUS_LABEL[status]}
            </Tag>
          ))}
          <Tag variant={variant} dot>
            Active
          </Tag>
        </div>
      ))}
      <div className="flex flex-col gap-4">
        {(["ok", "error", "warn", "off"] as const).map((s) => (
          <StatusDot key={s} status={s} label={s === "off" ? "Offline" : STATUS_LABEL[s]} />
        ))}
      </div>
    </div>
  ),
};

/** Editable tags: cross to remove, plus or Enter to add; a duplicate shakes. */
export const Editor: Story = {
  render: () => {
    const [tags, setTags] = useState(["oauth", "security"]);
    return (
      <div className="max-w-80">
        <TagEditor
          tags={tags}
          onAdd={(t) => setTags((l) => [...l, t])}
          onRemove={(t) => setTags((l) => l.filter((x) => x !== t))}
        />
      </div>
    );
  },
};
