import { IconButton, Panel, PixelGlyph, Rule, Tag, TagEditor } from "@core-nexus/ds";
import type { Epic } from "@core-nexus/types/mission";
import type { ReactElement, ReactNode } from "react";
import type { SelectedMission } from "./GalacticMap";

export type DetailTarget = ({ kind: "mission" } & SelectedMission) | { kind: "epic"; epic: Epic };

interface Props {
  target: DetailTarget;
  onClose: () => void;
  onTagAdd?: (tag: string) => void;
  onTagRemove?: (tag: string) => void;
}

/**
 * Front mark: a solid square in the front's own colour. The colour is the
 * front's current attribution (epic.color), kept as is until the patterns
 * of the fronts are settled.
 */
function FrontMark({ color }: { color: string }): ReactElement {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-3 shrink-0"
      style={{ background: color }}
    />
  );
}

/** A label over a value: the detail's facts. */
function Fact({ label, children }: { label: string; children: ReactNode }): ReactElement {
  return (
    <div className="flex flex-col gap-1">
      <span className="plabel-xs">{label}</span>
      <span className="font-display text-lg leading-none">{children}</span>
    </div>
  );
}

export function MissionDetail({ target, onClose, onTagAdd, onTagRemove }: Props): ReactElement {
  const isMission = target.kind === "mission";
  const epicColor = isMission ? target.epicColor : target.epic.color;
  const title = isMission ? target.mission.title : target.epic.title;
  const description = isMission ? target.mission.description : target.epic.description;
  const tags = isMission ? target.mission.tags : target.epic.tags;

  return (
    <Panel grow className="flex-1 min-h-0">
      <div className="h-full pscroll flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Tag variant="outline">{isMission ? target.mission.source : "Front"}</Tag>
          {isMission && target.mission.sourceRef && (
            <span className="plabel-xs flex-1 truncate">{target.mission.sourceRef}</span>
          )}
          <IconButton aria-label="Close" className="ml-auto" onClick={onClose}>
            <PixelGlyph glyph="cross" />
          </IconButton>
        </div>

        <h3 className="font-display text-xl leading-tight m-0">{title}</h3>

        {isMission && (
          <div className="flex items-center gap-2">
            <FrontMark color={epicColor} />
            <span className="plabel-sm">{target.epicTitle}</span>
          </div>
        )}

        {description && (
          <p className="m-0 border-l-4 border-paper pl-3 leading-normal">{description}</p>
        )}

        {isMission ? (
          <>
            <Fact label="State">{target.stateLabel}</Fact>
            {target.mission.assignees.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="plabel-xs">Assigned</span>
                <div className="flex flex-wrap gap-2">
                  {target.mission.assignees.map((a) => (
                    <Tag key={a} variant="outline">
                      {a}
                    </Tag>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex gap-8">
              <Fact label="Active directives">
                {target.epic.missions.filter((m) => !m.integrated).length}
              </Fact>
              <Fact label="Integrated">
                {target.epic.missions.filter((m) => m.integrated).length}
              </Fact>
            </div>
            <Rule />
            <div className="flex flex-col gap-2">
              <span className="plabel-xs">States</span>
              <ul className="m-0 p-0 list-none flex flex-col gap-1">
                {target.epic.states.map((state) => {
                  const count = target.epic.missions.filter(
                    (m) => m.stateId === state.id && !m.integrated,
                  ).length;
                  return (
                    <li key={state.id} className="flex items-center justify-between gap-3">
                      <span className="plabel-sm">{state.label}</span>
                      <span className="font-display text-lg leading-none">{count}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        )}

        <Rule />
        <div className="flex flex-col gap-2">
          <span className="plabel-xs" aria-hidden="true">
            Tags
          </span>
          <TagEditor tags={tags} onAdd={onTagAdd} onRemove={onTagRemove} />
        </div>
      </div>
    </Panel>
  );
}
