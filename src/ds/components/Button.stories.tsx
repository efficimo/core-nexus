import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { BUTTON_SIZES, BUTTON_VARIANTS, Button, type ButtonVariant } from "./Button";
import { PixelGlyph } from "./primitives/PixelGlyph";

const meta = {
  title: "2 Button",
  component: Button,
  args: {
    children: "Compile",
    variant: "solid",
    size: "md",
    disabled: false,
    busy: false,
    wave: true,
  },
  argTypes: {
    wave: {
      control: "select",
      options: [true, false, 6, 14, 24, 40],
      description: "Action wave on click: true (14 ticks), a length in ticks, false none",
    },
    variant: { control: "inline-radio", options: BUTTON_VARIANTS },
    size: { control: "inline-radio", options: BUTTON_SIZES },
    busy: { description: "aria-busy + aria-disabled, ignores clicks, no wave" },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sandbox: Story = {};

const LABEL: Record<ButtonVariant, string> = {
  solid: "Primary",
  outline: "Secondary",
  danger: "Purge",
  ghost: "Clear",
};
const VARIANTS = BUTTON_VARIANTS.map((v) => [v, LABEL[v]] as const);

export const Variants: Story = {
  render: () => (
    <div className="flex flex-col gap-6 items-start">
      {VARIANTS.map(([variant, label]) => (
        <div key={variant} className="flex gap-6 items-center">
          <Button variant={variant}>{label}</Button>
          <Button variant={variant} disabled>
            Disabled
          </Button>
        </div>
      ))}
    </div>
  ),
};

/**
 * Disabled ("not now": dotted stroke, ink fill, label in a 50 % dither)
 * against locked ("blocked by a right or a condition": the hatch, label on
 * ink — large buttons only). On ink and on paper.
 */
export const DisabledAndLocked: Story = {
  name: "Disabled and locked",
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex flex-col gap-0">
      {(["bg-ink", "bg-paper"] as const).map((bg) => (
        <div key={bg} className={`${bg} flex flex-col gap-6 p-8`}>
          <div className="flex flex-wrap gap-6 items-center">
            {VARIANTS.map(([variant, label]) => (
              <Button key={variant} variant={variant} disabled>
                {label}
              </Button>
            ))}
            {VARIANTS.map(([variant, label]) => (
              <Button key={variant} variant={variant} size="sm" disabled>
                {label}
              </Button>
            ))}
          </div>
          <div className="flex gap-6 items-center">
            <Button locked>Deploy — Grand Architect only</Button>
            <Button variant="outline" locked>
              Sealed
            </Button>
          </div>
        </div>
      ))}
    </div>
  ),
};

/** Level 2b: same button, compact. */
export const Compact: Story = {
  name: "2b Compact",
  render: () => (
    <div className="flex gap-4 items-center">
      {VARIANTS.map(([variant, label]) => (
        <Button key={variant} variant={variant} size="sm">
          {label}
        </Button>
      ))}
      <Button size="sm" disabled aria-label="Decrease">
        <PixelGlyph glyph="minus" />
      </Button>
      <Button size="sm" aria-label="Increase">
        <PixelGlyph glyph="plus" />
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
        <Button variant="solid" busy={busy} onClick={() => setClicks((n) => n + 1)}>
          {busy ? "Verifying…" : "Authenticate"}
        </Button>
        <Button onClick={() => setBusy((b) => !b)}>{busy ? "Stop" : "Make busy"}</Button>
        <output>clicks: {clicks}</output>
      </div>
    );
  },
};
