import type { Meta, StoryObj } from "@storybook/react-vite";
import { type CSSProperties, useState } from "react";
import { PALETTE_FILLS, type PaletteFill } from "../styles/palette";
import { BUTTON_SIZES, BUTTON_VARIANTS, Button, type ButtonVariant } from "./Button";
import { ICONS } from "./icons/icons";
import { PixelIcon } from "./icons/PixelIcon";
import { Inverted } from "./primitives/Inverted";

const meta = {
  title: "Design System/Button",
  component: Button,
  args: {
    children: "Compile",
    variant: "outline",
    size: "md",
    selected: false,
    fill: "none",
    danger: false,
    disabled: false,
    busy: false,
    wave: false,
    glint: false,
  },
  argTypes: {
    wave: {
      control: "select",
      options: [false, true, 8, 16, 24, 40],
      description: "Action wave on click, off by default: true (16 ticks), a length in ticks",
    },
    glint: {
      control: "select",
      options: [false, true, "tr", "tl", "br", "bl"],
      description: "Glint on click, off by default: a star on a corner (true = tr)",
    },
    variant: { control: "inline-radio", options: BUTTON_VARIANTS },
    selected: { description: "Solid paper, aria-pressed; wins over fill" },
    fill: { control: "select", options: PALETTE_FILLS },
    danger: { description: 'Destructive action: the filled error sign and "!!" before the label' },
    size: { control: "inline-radio", options: BUTTON_SIZES },
    busy: { description: "aria-busy + aria-disabled, ignores clicks, no wave" },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sandbox: Story = {};

const STATES = ["rest", "hover", "selected", "disabled", "locked", "busy"] as const;
type State = (typeof STATES)[number];

/** Hover cannot be forced: this column draws it with the same tokens. */
const HOVER = {
  "--fill": "var(--paper)",
  "--lip": "var(--ink)",
  "--label-bg": "transparent",
  color: "var(--ink)",
} as CSSProperties;

function Cell({
  variant,
  fill,
  state,
}: {
  variant: ButtonVariant;
  fill: PaletteFill;
  state: State;
}) {
  return (
    <Button
      variant={variant}
      fill={fill}
      selected={state === "selected" || undefined}
      disabled={state === "disabled"}
      locked={state === "locked"}
      busy={state === "busy"}
      style={state === "hover" ? HOVER : undefined}
    >
      {fill === "none" ? "Compile" : fill}
    </Button>
  );
}

function Grid({ variant }: { variant: ButtonVariant }) {
  return (
    <table className="border-separate [border-spacing:12px]">
      <caption className="plabel text-left">{variant}</caption>
      <thead>
        <tr>
          <th className="plabel-sm text-left">fill</th>
          {STATES.map((st) => (
            <th key={st} className="plabel-sm text-left">
              {st}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {PALETTE_FILLS.map((fill) => (
          <tr key={fill}>
            <th className="plabel-sm text-left">{fill}</th>
            {STATES.map((st) => (
              <td key={st}>
                <Cell variant={variant} fill={fill} state={st} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Shape × fill × state. Selected wins over the fill; disabled keeps it,
 * with a dotted stroke; locked and busy draw the hatch over it. On ink, then
 * on paper (ink and paper swapped).
 */
export const Matrix: Story = {
  name: "Shape, fill and state",
  parameters: { controls: { disable: true }, layout: "fullscreen" },
  render: () => (
    <div className="flex flex-col">
      <div className="flex flex-col gap-6 p-6">
        {BUTTON_VARIANTS.map((v) => (
          <Grid key={v} variant={v} />
        ))}
      </div>
      <Inverted className="flex flex-col gap-6 p-6">
        {BUTTON_VARIANTS.map((v) => (
          <Grid key={v} variant={v} />
        ))}
      </Inverted>
    </div>
  ),
};

/** Level 2b: same button, compact. */
export const Compact: Story = {
  name: "Compact",
  render: () => (
    <div className="flex gap-4 items-center">
      <Button size="sm">Outline</Button>
      <Button size="sm" selected>
        Selected
      </Button>
      <Button size="sm" danger>
        Purge
      </Button>
      <Button size="sm" variant="ghost">
        Clear
      </Button>
      <Button size="sm" disabled aria-label="Decrease">
        <PixelIcon def={ICONS.minus} scale={2} />
      </Button>
      <Button size="sm" aria-label="Increase">
        <PixelIcon def={ICONS.plus} scale={2} />
      </Button>
    </div>
  ),
};

/**
 * Busy: the hatch scrolls under the label; aria-busy and aria-disabled, the
 * click is ignored (no wave), the focus stays on the button.
 */
export const Busy: Story = {
  parameters: { controls: { disable: true } },
  render: () => {
    const [busy, setBusy] = useState(false);
    const [clicks, setClicks] = useState(0);
    return (
      <div className="flex gap-6 items-center">
        <Button busy={busy} onClick={() => setClicks((n) => n + 1)}>
          {busy ? "Verifying…" : "Authenticate"}
        </Button>
        <Button onClick={() => setBusy((b) => !b)}>{busy ? "Stop" : "Make busy"}</Button>
        <output>clicks: {clicks}</output>
      </div>
    );
  },
};
