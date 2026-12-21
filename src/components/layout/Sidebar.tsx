import {
  ArchitectesIcon,
  CyclesIcon,
  DashboardIcon,
  DirectivesIcon,
  ImplantsIcon,
  SigilsIcon,
  SparksIcon,
} from "@core-nexus/components/icons/navIcons";
import { Link } from "@tanstack/react-router";
import type { ComponentType, ReactElement, SVGProps } from "react";

const NAV: {
  section: string;
  items: {
    to: string;
    icon: ComponentType<SVGProps<SVGSVGElement>>;
    label: string;
    exact: boolean;
  }[];
}[] = [
  {
    section: "Navigation",
    items: [
      { to: "/", icon: DashboardIcon, label: "Dashboard", exact: true },
      { to: "/architects", icon: ArchitectesIcon, label: "Architects", exact: false },
      { to: "/sparks", icon: SparksIcon, label: "Sparks", exact: false },
      { to: "/implants", icon: ImplantsIcon, label: "Implants", exact: false },
      { to: "/sigils", icon: SigilsIcon, label: "Sigils", exact: false },
      { to: "/directives", icon: DirectivesIcon, label: "Directives", exact: false },
      { to: "/cycles", icon: CyclesIcon, label: "Cycles", exact: false },
    ],
  },
];

/* Hover, focus and the current page invert the entry (pinv-interactive,
   on aria-current); the current page also carries the `>` prompt. */
const navBase =
  "pinv-interactive group flex items-center gap-3 px-4 py-2 text-[18px] leading-none tracking-wide uppercase no-underline text-paper outline-none";

export function Sidebar(): ReactElement {
  return (
    <nav className="[grid-column:1] [grid-row:2/4] bg-ink pscroll flex flex-col py-4">
      {NAV.map((group) => (
        <div key={group.section} className="mb-2">
          <div className="px-4 pt-1 pb-3 font-display text-[10px] leading-none tracking-ultra uppercase">
            {group.section}
          </div>
          {group.items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={navBase}
                activeProps={{ "aria-current": "page" }}
                activeOptions={{ exact: item.exact }}
              >
                <span
                  aria-hidden="true"
                  className="w-[1ch] hidden group-aria-[current=page]:inline"
                >
                  &gt;
                </span>
                <Icon className="size-4 shrink-0 block" />
                {item.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
