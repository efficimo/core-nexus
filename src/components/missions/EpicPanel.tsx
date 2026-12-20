import { Button, ListRow, Panel, PixelGlyph } from "@core-nexus/ds";
import type { Epic } from "@core-nexus/types/mission";
import type { ReactElement } from "react";
import { EPICS_PAGE_SIZE } from "./config";

interface Props {
  epics: Epic[];
  startIndex: number;
  onStartIndexChange: (idx: number) => void;
  hoveredEpicId: string | null;
  onHover: (id: string | null) => void;
  selectedEpicId: string | null;
  onSelect: (epic: Epic | null) => void;
}

/** Reserves the height of a pager button, so the list does not jump. */
const PAGER_SPACER = <div aria-hidden="true" className="h-8" />;

export function EpicPanel({
  epics,
  startIndex,
  onStartIndexChange,
  hoveredEpicId,
  onHover,
  selectedEpicId,
  onSelect,
}: Props): ReactElement {
  const hasPagination = epics.length > EPICS_PAGE_SIZE;
  const displayed = hasPagination ? epics.slice(startIndex, startIndex + EPICS_PAGE_SIZE) : epics;
  const nextCount = Math.max(0, epics.length - startIndex - EPICS_PAGE_SIZE);

  return (
    <Panel title={`Campaign fronts · ${epics.length}`} flush>
      {hasPagination && (
        <div className="px-3 pb-2">
          {startIndex > 0 ? (
            <Button
              size="sm"
              variant="ghost"
              className="w-full"
              onClick={() => onStartIndexChange(Math.max(0, startIndex - EPICS_PAGE_SIZE))}
            >
              <span className="inline-flex items-center gap-2">
                <PixelGlyph glyph="up" />
                {startIndex} previous front{startIndex > 1 ? "s" : ""}
              </span>
            </Button>
          ) : (
            PAGER_SPACER
          )}
        </div>
      )}

      <div>
        {displayed.map((epic) => {
          const active = epic.missions.filter((m) => !m.integrated).length;
          const isSel = selectedEpicId === epic.id;
          // Highlighted from the map: inverted like a hover; the selection
          // also carries the `>` prompt.
          const isHovered = hoveredEpicId === epic.id;
          return (
            <ListRow
              key={epic.id}
              label={epic.title}
              icon={
                // The front's current colour attribution, kept until its
                // pattern is settled.
                <span
                  aria-hidden="true"
                  className="block size-3"
                  style={{ background: epic.color }}
                />
              }
              aside={active > 0 ? <span className="font-display">{active}</span> : undefined}
              active={isSel}
              className={isHovered && !isSel ? "pinv" : undefined}
              onClick={() => onSelect(isSel ? null : epic)}
              onMouseEnter={() => onHover(epic.id)}
              onMouseLeave={() => onHover(null)}
            />
          );
        })}
      </div>

      {hasPagination && (
        <div className="px-3 pt-2 pb-3">
          {nextCount > 0 ? (
            <Button
              size="sm"
              variant="ghost"
              className="w-full"
              onClick={() => onStartIndexChange(startIndex + EPICS_PAGE_SIZE)}
            >
              <span className="inline-flex items-center gap-2">
                {nextCount} next front{nextCount > 1 ? "s" : ""}
                <PixelGlyph glyph="down" />
              </span>
            </Button>
          ) : (
            PAGER_SPACER
          )}
        </div>
      )}
    </Panel>
  );
}
