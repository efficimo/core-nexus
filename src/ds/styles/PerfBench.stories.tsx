import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect } from "react";
import { Button } from "../components/Button";
import { sightings } from "../components/collection/bestiary";
import { DataGrid } from "../components/DataGrid";
import { Loader } from "../components/Loader";
import { Rule } from "../components/Rule";
import { ToastRegion, toast } from "../components/Toast";

const meta = {
  title: "Design System/Perf bench",
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The fixed scenario of the animation cost measure: a busy DataGrid (reload hatch), three toasts with their ring, a Loader, a running Rule and busy buttons, all on screen and running together.",
      },
    },
  },
} satisfies Meta;

export default meta;

const ROWS = sightings(4);

type Parts = { grid: boolean; toasts: boolean; loader: boolean; buttons: boolean; rule: boolean };

function Bench({ grid, toasts, loader, buttons, rule }: Parts) {
  useEffect(() => {
    if (!toasts) return;
    // Long rings: they stay on screen through the whole measure.
    for (const title of ["Sector scan", "Patch compiled", "Wasp spotted"]) {
      toast({ title, duration: 100_000 });
    }
  }, [toasts]);
  return (
    <div className="flex flex-col gap-6 p-6" style={{ maxWidth: 880 }}>
      {grid && (
        <DataGrid
          label="Sightings"
          items={ROWS}
          itemKey={(s) => s.id}
          columns={[
            { key: "creature", header: "Creature" },
            { key: "sector", header: "Sector", width: 60 },
          ]}
          busy
          height={70}
        />
      )}
      <div className="flex items-center gap-6">
        {loader && <Loader showLabel />}
        {buttons && <Button busy>Compile</Button>}
        {buttons && <Button busy>Deploy</Button>}
      </div>
      {rule && <Rule variant="dots" animate />}
      <ToastRegion />
    </div>
  );
}

/** Each part can be turned off (args), to measure it alone. */
export const Scenario: StoryObj<Parts> = {
  args: { grid: true, toasts: true, loader: true, buttons: true, rule: true },
  render: (args) => <Bench {...args} />,
};
