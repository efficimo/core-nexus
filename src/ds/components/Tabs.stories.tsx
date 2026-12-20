import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Ledger } from "./Ledger";
import { Inverted } from "./primitives/Inverted";
import { TABS_ACTIVATIONS, Tabs } from "./Tabs";
import { Tag } from "./Tag";

type Args = { activation: (typeof TABS_ACTIVATIONS)[number]; lazy: boolean };

const meta = {
  title: "Design System/Tabs",
  args: { activation: "auto", lazy: false },
  argTypes: { activation: { control: "inline-radio", options: TABS_ACTIVATIONS } },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

function Demo({ activation, lazy }: Args) {
  const [value, setValue] = useState("dossier");
  return (
    <div style={{ maxWidth: 640 }}>
      <Tabs value={value} onValueChange={setValue} activation={activation} lazy={lazy}>
        <Tabs.List label="Bug file">
          <Tabs.Tab value="dossier">Dossier</Tabs.Tab>
          <Tabs.Tab value="sightings" badge={12}>
            Sightings
          </Tabs.Tab>
          <Tabs.Tab value="alerts" badge={<Tag status="error">3</Tag>}>
            Alerts
          </Tabs.Tab>
          <Tabs.Tab value="archive" disabled>
            Archive
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="dossier">
          <Ledger
            entries={[
              { label: "Designation", value: "Loop Mantis" },
              { label: "Sector", value: "Marée Glitch" },
              { label: "Threat", value: "Warning" },
            ]}
          />
        </Tabs.Panel>
        <Tabs.Panel value="sightings">Twelve sightings in the Haute-Stack this cycle.</Tabs.Panel>
        <Tabs.Panel value="alerts">Three open alerts. The Ligne Zéro holds.</Tabs.Panel>
        <Tabs.Panel value="archive">Sealed.</Tabs.Panel>
      </Tabs>
      <p className="plabel-sm mt-6">value = {value}</p>
    </div>
  );
}

/**
 * Terminal: the open tab inverted with ">", a solid rule under the strip.
 * Arrows, Home and End move between tabs (the disabled one is skipped).
 */
export const Terminal: Story = { render: (args) => <Demo {...args} /> };

/** Manual activation (Enter or Space) and lazy panels. */
export const ManualLazy: Story = {
  args: { activation: "manual", lazy: true },
  render: (args) => <Demo {...args} />,
};

/** A strip wider than its box scrolls, pixel scrollbar. */
export const Overflow: Story = {
  render: () => {
    const names = [
      "NullKrab",
      "Loop Mantis",
      "Race Scorpion",
      "Cache Beetle",
      "Off-by-One Locust",
      "Deadlock Lobster",
      "Dependency Spider",
      "Memory Leech",
      "Phantom Ant",
      "Merge Kraken",
      "Latency Wasp",
      "Stack Overflow Hermit",
    ];
    return (
      <div style={{ maxWidth: 520 }}>
        <Tabs defaultValue={names[0]}>
          <Tabs.List label="Bestiary">
            {names.map((n) => (
              <Tabs.Tab key={n} value={n}>
                {n}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          {names.map((n) => (
            <Tabs.Panel key={n} value={n}>
              File of the {n}.
            </Tabs.Panel>
          ))}
        </Tabs>
      </div>
    );
  },
};

/** On a paper surface. */
export const OnPaper: Story = {
  render: (args) => (
    <Inverted className="p-6">
      <Demo {...args} />
    </Inverted>
  ),
};
