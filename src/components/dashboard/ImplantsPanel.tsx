import { ImplantIcon } from "@core-nexus/components/ImplantIcon";
import { ImplantsIcon } from "@core-nexus/components/icons/navIcons";
import { Panel } from "@core-nexus/ds";
import type { Implant } from "@core-nexus/types/implant";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";

/** The Implants, a shortcut each: an icon and a name. */
export function ImplantsPanel({ implants }: { implants: readonly Implant[] }): ReactElement {
  if (implants.length === 0) {
    return <Panel title="Implants" empty={{ label: "No Implant yet.", icon: <ImplantsIcon /> }} />;
  }
  return (
    <Panel title="Implants">
      <ul className="grid gap-2 [grid-template-columns:repeat(auto-fill,minmax(200px,1fr))]">
        {implants.map((implant) => (
          <li key={implant.id}>
            <Link
              to="/implants/$implantId"
              params={{ implantId: implant.id }}
              title={implant.description}
              className="pinv-interactive flex items-center gap-3 p-3 outline-none"
            >
              <span className="grid size-8 shrink-0 place-items-center">
                <ImplantIcon icon={implant.icon} box={32} />
              </span>
              <span className="min-w-0 truncate text-[16px] leading-tight">{implant.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
