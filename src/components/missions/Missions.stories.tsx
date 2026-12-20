import { MOCK_EPICS } from "@core-nexus/data/mockEpics";
import type { Epic } from "@core-nexus/types/mission";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactElement, useState } from "react";
import { EpicPanel } from "./EpicPanel";
import { type DetailTarget, MissionDetail } from "./MissionDetail";
import { MissionLegend } from "./MissionLegend";

const meta = {
  title: "Core Nexus/Domain/Missions",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function firstMission(epic: Epic): DetailTarget {
  const mission = epic.missions[0];
  if (!mission) return { kind: "epic", epic };
  return {
    kind: "mission",
    mission,
    epicTitle: epic.title,
    epicColor: epic.color,
    stateLabel: epic.states.find((s) => s.id === mission.stateId)?.label ?? mission.stateId,
  };
}

/** The side panels of the missions page, on the mock fronts (no map). */
function MissionsSide({ start }: { start: "mission" | "epic" }): ReactElement {
  const [epics, setEpics] = useState(MOCK_EPICS);
  const [startIndex, setStartIndex] = useState(0);
  const [hovered, setHovered] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(MOCK_EPICS[0]?.id ?? null);
  const [mode, setMode] = useState(start);
  const epic = epics.find((e) => e.id === selectedId) ?? null;
  const target: DetailTarget | null = epic
    ? mode === "epic"
      ? { kind: "epic", epic }
      : firstMission(epic)
    : null;

  function editTags(update: (tags: string[]) => string[]) {
    if (!epic) return;
    setEpics((list) =>
      list.map((e) => {
        if (e.id !== epic.id) return e;
        if (mode === "epic") return { ...e, tags: update(e.tags) };
        const [m, ...rest] = e.missions;
        return m ? { ...e, missions: [{ ...m, tags: update(m.tags) }, ...rest] } : e;
      }),
    );
  }

  return (
    <div className="grid grid-cols-[280px_1fr_320px] gap-4 p-6 h-[760px]">
      <EpicPanel
        epics={epics}
        startIndex={startIndex}
        onStartIndexChange={setStartIndex}
        hoveredEpicId={hovered}
        onHover={setHovered}
        selectedEpicId={selectedId}
        onSelect={(e) => {
          setSelectedId(e?.id ?? null);
          setMode("epic");
        }}
      />
      <div className="dither-page" />
      <div className="grid [grid-template-rows:auto_1fr] gap-3 min-h-0">
        <MissionLegend />
        <div className="min-h-0 flex flex-col">
          {target && (
            <MissionDetail
              target={target}
              onClose={() => setSelectedId(null)}
              onTagAdd={(t) => editTags((l) => [...l, t])}
              onTagRemove={(t) => editTags((l) => l.filter((x) => x !== t))}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export const MissionSelected: Story = { render: () => <MissionsSide start="mission" /> };
export const FrontSelected: Story = { render: () => <MissionsSide start="epic" /> };
