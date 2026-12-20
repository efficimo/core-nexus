import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactElement } from "react";
import { PixelStyleProvider } from "../styles/pixelStyle";
import { Loader, type LoaderProps, RingLoader } from "./Loader";
import { Inverted } from "./primitives/Inverted";

const meta = {
  title: "Design System/Loader",
  component: Loader,
  args: { label: "Loading", showLabel: true, size: 9 },
  argTypes: {
    size: { control: { type: "range", min: 5, max: 25, step: 2 } },
  },
  parameters: {
    docs: {
      description: {
        component:
          'role="status", aria-live polite; the label is always read, shown with `showLabel`. The default draws a segment of four cells round the pixel ring of CountdownRing, one cell per tick. An app sets its own loader on PixelStyleProvider (`loader`); a `loader` prop overrides it in one place.',
      },
    },
  },
} satisfies Meta<typeof Loader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <div className="flex flex-col gap-6">
      <div className="flex items-end gap-10 p-6">
        <Loader {...args} />
        <Loader size={5} />
        <Loader size={13} />
        <Loader size={21} />
      </div>
      <Inverted className="flex items-end gap-10 p-6">
        <Loader {...args} />
        <Loader size={13} />
      </Inverted>
    </div>
  ),
};

/** A stand-in for an app's loader: three cells blinking in turn (CSS, still under reduced motion). */
function Dots({ size }: LoaderProps): ReactElement {
  return (
    <span className="inline-flex gap-1" style={{ height: `calc(${size} * var(--px))` }}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="animate-blink self-center bg-current"
          style={{ width: "var(--px)", height: "var(--px)", animationDelay: `${i * 0.2}s` }}
        />
      ))}
    </span>
  );
}

/** The provider sets the app's loader for every <Loader /> below; a `loader` prop overrides it. */
export const ProviderOverride: Story = {
  name: "Override via the provider",
  render: (args) => (
    <PixelStyleProvider loader={Dots}>
      <div className="flex items-end gap-10 p-6">
        <Loader {...args} label="From the provider" />
        <Loader {...args} label="Local override: the ring" loader={RingLoader} />
      </div>
    </PixelStyleProvider>
  ),
};

/**
 * Under reduced motion the ring's segment stays at twelve o'clock: the
 * loader still says "Loading" (status) without moving. Turn on
 * prefers-reduced-motion in the system or the devtools to see it.
 */
export const ReducedMotion: Story = {
  name: "Reduced motion",
  render: (args) => (
    <div className="p-6">
      <Loader {...args} label="Loading (still under reduced motion)" />
    </div>
  ),
};
