import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactElement, useState } from "react";
import { Button } from "./Button";
import {
  EDGE_CARD_ALIGNS,
  EDGE_CARD_SIDES,
  EdgeCard,
  type EdgeCardAlign,
  type EdgeCardSide,
} from "./EdgeCard";
import { EdgeDock } from "./EdgeDock";
import { ICONS, PixelIcon } from "./icons";
import { Ledger } from "./Ledger";

type Args = {
  side: EdgeCardSide;
  align: EdgeCardAlign;
  width: number;
  ticks: number;
};

const meta = {
  title: "Design System/Edge card",
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A tab out of an edge of the screen, an icon at rest, that lengthens then grows into a card on hover, keyboard focus or tap. A click on its title pins it; with onClick, the whole card is one button.",
      },
    },
  },
  args: { side: "right", align: "center", width: 72, ticks: 6 },
  argTypes: {
    side: { control: "inline-radio", options: EDGE_CARD_SIDES },
    align: { control: "inline-radio", options: EDGE_CARD_ALIGNS },
    width: { control: { type: "range", min: 40, max: 120, step: 4 }, description: "In --px" },
    ticks: { control: { type: "range", min: 1, max: 16, step: 1 }, description: "Opening length" },
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

function Page({ children }: { children: ReactElement | ReactElement[] }): ReactElement {
  return <div className="min-h-dvh p-6 text-[15px]">{children}</div>;
}

/** An icon at rest; open, a text and its buttons. */
export const Sandbox: Story = {
  render: (args) => {
    const [sent, setSent] = useState(0);
    return (
      <Page>
        <p>Algorithms sent: {sent}</p>
        <EdgeCard {...args} icon={<PixelIcon def={ICONS.warning} />} title="Breach detected">
          <p>The Merge Kraken is pushing on Ligne Zéro. Two verrous still hold.</p>
          <div className="mt-4 flex gap-3">
            <Button size="sm" onClick={() => setSent((n) => n + 1)}>
              Send
            </Button>
            <Button size="sm" variant="ghost">
              Ignore
            </Button>
          </div>
        </EdgeCard>
      </Page>
    );
  },
};

/** With onClick: the whole card is one button, nothing to aim at. */
export const WholeButton: Story = {
  name: "Whole card as a button",
  render: (args) => {
    const [count, setCount] = useState(0);
    return (
      <Page>
        <p>Deployed: {count}</p>
        <EdgeCard
          {...args}
          icon={<PixelIcon def={ICONS.star} scale={2} />}
          title="Deploy the Algorithm"
          onClick={() => setCount((n) => n + 1)}
        >
          Haute-Stack is ready: three modules compiled, none corrupted.
        </EdgeCard>
      </Page>
    );
  },
};

/**
 * Several cards on one edge, placed by an EdgeDock: an icon with a count
 * (`peek`), a status that only lengthens, a card with buttons, a whole button.
 */
export const Dock: Story = {
  render: ({ side, align, width, ticks }) => {
    const [log, setLog] = useState("nothing yet");
    const [run, setRun] = useState(0);
    const size = { width, ticks };
    return (
      <Page>
        <div className="flex items-center gap-4">
          <p>Last action: {log}</p>
          <Button size="sm" variant="ghost" onClick={() => setRun((n) => n + 1)}>
            Replay the entrance
          </Button>
        </div>
        <EdgeDock key={run} side={side} align={align} label="Ligne Zéro">
          <EdgeCard
            {...size}
            icon={<PixelIcon def={ICONS.bang} scale={3} />}
            peek={<span className="plabel">12</span>}
            title="Open bugs"
          >
            <Ledger
              entries={[
                { label: "NullKrab", value: "7" },
                { label: "Heisenbug", value: "4" },
                { label: "Merge Kraken", value: "1" },
              ]}
            />
          </EdgeCard>
          <EdgeCard
            {...size}
            icon={<PixelIcon def={ICONS.check} scale={3} />}
            title="Nœud ∞ online"
          />
          <EdgeCard {...size} icon={<PixelIcon def={ICONS.warning} />} title="Breach detected">
            <p>Two verrous still hold.</p>
            <div className="mt-4 flex gap-3">
              <Button size="sm" onClick={() => setLog("sent")}>
                Send
              </Button>
            </div>
          </EdgeCard>
          <EdgeCard
            {...size}
            icon={<PixelIcon def={ICONS.settings} />}
            title="Settings"
            onClick={() => setLog("settings")}
          >
            The whole card is the button.
          </EdgeCard>
        </EdgeDock>
      </Page>
    );
  },
};

/** Every edge and place, in a box (`contained`). */
export const Edges: Story = {
  render: ({ ticks }) => (
    <Page>
      <div className="relative h-[calc(100dvh-48px)] min-h-[560px] overflow-hidden outline outline-4 outline-paper">
        {EDGE_CARD_SIDES.flatMap((side) =>
          EDGE_CARD_ALIGNS.map((align) => (
            <EdgeCard
              key={`${side}-${align}`}
              contained
              side={side}
              align={align}
              offset={align === "center" ? 0 : 20}
              width={56}
              ticks={ticks}
              icon={<PixelIcon def={ICONS.diamond} scale={3} />}
              title={`${side} ${align}`}
            >
              It lengthens, then it grows.
            </EdgeCard>
          )),
        )}
      </div>
    </Page>
  ),
};

/** Pinned from the start; its title inverted, a click on it lets it go. */
export const Pinned: Story = {
  render: (args) => (
    <Page>
      <EdgeCard
        {...args}
        defaultOpen
        icon={<PixelIcon def={ICONS.eye} scale={2} />}
        title="Watching the Faille"
      >
        Nothing moved since the last tick.
      </EdgeCard>
    </Page>
  ),
};
