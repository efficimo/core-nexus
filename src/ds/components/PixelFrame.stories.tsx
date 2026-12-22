import type { Meta, StoryObj } from "@storybook/react-vite";
import { IconButton } from "./IconButton";
import { Input } from "./Input";
import { ICONS } from "./icons/icons";
import { PixelIcon } from "./icons/PixelIcon";
import { Panel } from "./Panel";
import {
  FRAME_FILLS,
  FRAME_STROKES,
  Frame,
  type FrameFill,
  type FrameStroke,
} from "./primitives/Frame";
import { Tag } from "./Tag";

type SandboxArgs = {
  label: string;
  /** Unset: follows the toolbar radius; 0 to 6 sets a local radius. */
  radius?: number;
  fill: FrameFill;
  stroke: FrameStroke;
  inverted: boolean;
  width: number;
  height: number;
};

const meta = {
  title: "Design System/Pixel frame",
  args: { label: "Frame", fill: "ink", stroke: "paper", inverted: false, width: 224, height: 112 },
  argTypes: {
    radius: {
      control: { type: "range", min: 0, max: 6, step: 1 },
      description: "Unset: follows the toolbar radius",
    },
    fill: { control: "inline-radio", options: FRAME_FILLS },
    stroke: { control: "inline-radio", options: FRAME_STROKES },
    width: { control: { type: "range", min: 48, max: 480, step: 4 } },
    height: { control: { type: "range", min: 48, max: 320, step: 4 } },
  },
  parameters: {
    docs: {
      description: {
        component:
          '`<Frame>` (the `pframe` utility underneath): stepped corners set by `--r` ("Radius" toolbar) or a local `radius`, capped by `height`; 1 `--px` stroke (`stroke`); a fill, colour or pattern (`fill`).',
      },
    },
  },
} satisfies Meta<SandboxArgs>;

export default meta;
type Story = StoryObj<SandboxArgs>;

export const Sandbox: Story = {
  render: ({ label, radius, fill, stroke, inverted, width, height }) => (
    <Frame
      radius={radius}
      fill={fill}
      stroke={stroke}
      inverted={inverted}
      className="p-5 font-display text-sm tracking-widest uppercase"
      style={{ width, height }}
    >
      {label && <span className={fill === "ink" || inverted ? "" : "bg-ink px-1"}>{label}</span>}
    </Frame>
  ),
};

const box = "w-56 h-28 p-5 font-display text-sm tracking-widest uppercase";

export const States: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex flex-wrap gap-8">
      <Frame className={box}>Idle</Frame>
      <Frame className={box} inverted>
        Inverted
      </Frame>
      <Frame className={box} stroke="dots">
        <span className="[mask:var(--dither-mask)]">Disabled</span>
      </Frame>
      <Frame className={box} fill="hatch">
        <span className="bg-ink px-1">Locked</span>
      </Frame>
      <Frame className={box} fill="dither-50">
        <span className="bg-ink px-1">Dither 50</span>
      </Frame>
      <Frame className={box} fill="dither-25">
        <span className="bg-ink px-1">Dither 25</span>
      </Frame>
    </div>
  ),
};

export const Radii: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex flex-wrap gap-8">
      {[0, 1, 2, 3, 4, 6].map((r) => (
        <div key={r} className="flex flex-col gap-2 items-start">
          <Frame radius={r} className="w-24 h-24" />
          <span className="text-lg">r = {r}</span>
        </div>
      ))}
    </div>
  ),
};

function Inside() {
  return (
    <div className="flex items-center gap-3">
      <Input aria-label="Sector" placeholder="Sector" />
      <Tag variant="outline">Boss</Tag>
      <Frame className="p-2">Frame</Frame>
      <IconButton aria-label="Clear">
        <PixelIcon def={ICONS.x} scale={4} />
      </IconButton>
    </div>
  );
}

/**
 * What is inside a frame starts from the defaults: neither the hatch of a
 * locked panel, nor the paper of an inverted frame, nor a local radius goes
 * down. Only IconButton takes the ground of its zone (`--ground`).
 */
export const Nested: Story = {
  render: () => (
    <div className="flex max-w-[640px] flex-col gap-4">
      <Panel title="Locked" locked>
        <Inside />
      </Panel>
      <Frame inverted className="p-4">
        <Inside />
      </Frame>
      <Frame radius={6} fill="dither-50" className="p-6">
        <Inside />
      </Frame>
    </div>
  ),
};
