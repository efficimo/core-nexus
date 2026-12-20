import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { Button } from "./Button";
import { IconButton } from "./IconButton";
import { ICONS } from "./icons/icons";
import { PixelIcon } from "./icons/PixelIcon";
import { CountdownRing } from "./primitives/CountdownRing";

const meta = {
  title: "Design System/Countdown ring",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj;

function Demo() {
  // A new key restarts every ring.
  const [run, setRun] = useState(0);
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState<string[]>([]);
  const end = (what: string) => () => setDone((d) => [...d, what]);
  const cell = (label: string, ring: ReactNode) => (
    <figure className="flex flex-col items-center gap-2">
      {ring}
      <figcaption className="plabel-sm">{label}</figcaption>
    </figure>
  );
  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-3">
        <Button
          onClick={() => {
            setRun((r) => r + 1);
            setDone([]);
          }}
        >
          Restart
        </Button>
        <Button selected={paused} onClick={() => setPaused((p) => !p)}>
          Pause
        </Button>
      </div>
      <div key={run} className="flex flex-wrap items-end gap-8">
        {cell(
          "drain, 100 ticks",
          <CountdownRing duration={100} paused={paused} onDone={end("drain")}>
            <PixelIcon def={ICONS.cross} scale={4} />
          </CountdownRing>,
        )}
        {cell(
          "fill, 100 ticks",
          <CountdownRing duration={100} mode="fill" paused={paused} onDone={end("fill")}>
            <PixelIcon def={ICONS.diamond} scale={4} />
          </CountdownRing>,
        )}
        {cell(
          "paused",
          <CountdownRing duration={100} paused>
            <PixelIcon def={ICONS.cross} scale={4} />
          </CountdownRing>,
        )}
        {cell(
          "on IconButton",
          <IconButton
            aria-label="Dismiss (closes automatically)"
            countdown={{ duration: 60, paused, onDone: end("button") }}
          >
            <PixelIcon def={ICONS.cross} scale={4} />
          </IconButton>,
        )}
        {cell(
          "radius 4, the Toast's close",
          <IconButton
            aria-label="Dismiss (closes automatically)"
            countdown={{ duration: 60, paused, onDone: end("toast"), radius: 4 }}
          >
            <PixelIcon def={ICONS.x} scale={4} />
          </IconButton>,
        )}
      </div>
      <output className="plabel-sm">done: {done.join(", ") || "—"}</output>
    </div>
  );
}

/** Drain, fill and paused, on ink then on paper (an inverted zone). */
export const Modes: Story = {
  render: () => (
    <div className="flex flex-col">
      <div className="p-6">
        <Demo />
      </div>
      <div className="pinv p-6">
        <Demo />
      </div>
    </div>
  ),
};
