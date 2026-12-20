import { Frame, Rule } from "@core-nexus/ds";
import type { ReactElement } from "react";

/**
 * Edge-to-centre progression, without opacity: four marks from the sparsest
 * dither to solid paper (greys exist only as dithers).
 */
const PROGRESSION = ["var(--dither-25)", "var(--dither-50)", "var(--dither-75)", "var(--paper)"];

export function MissionLegend(): ReactElement {
  return (
    <Frame as="aside" aria-label="Legend" className="flex flex-col gap-3 px-4 pt-3 pb-4 w-full">
      <div className="flex flex-col gap-2">
        <span className="plabel-xs">Front progression</span>
        <div className="flex items-center gap-2">
          <span className="plabel-xs">Edge</span>
          <div className="flex gap-1 items-center" aria-hidden="true">
            {PROGRESSION.map((bg) => (
              <span key={bg} className="block size-2" style={{ background: bg }} />
            ))}
          </div>
          <span className="plabel-xs">Center</span>
        </div>
        <p className="m-0 leading-snug">Directives progress from the edge toward the Core Nexus.</p>
      </div>

      <Rule />

      <div className="flex flex-col gap-2">
        <span className="plabel-xs">Final state</span>
        <div className="flex items-center gap-2">
          {/* The map's integrated pin: a solid pixel diamond with a hole. */}
          <svg
            width="20"
            height="20"
            viewBox="0 0 5 5"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path
              fill="var(--paper)"
              fillRule="evenodd"
              d="M2 0h1v1h1v1h1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h1v-1h1z M2 2v1h1v-1z"
            />
          </svg>
          <span>Integrated into the Core</span>
        </div>
      </div>
    </Frame>
  );
}
