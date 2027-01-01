import { ACTION_TEAMS } from "@core-nexus/components/icons/actionIcons";
import { PixelIcon } from "@core-nexus/ds";
import { Link } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { SECTIONS, SQUADS_URL } from "./nav";

/* Hover, focus and the current page invert the entry (pinv-interactive,
   on aria-current); the current page also carries the `>` prompt. */
const navBase =
  "pinv-interactive group flex items-center gap-3 px-4 py-2 text-[18px] leading-none tracking-wide uppercase no-underline text-paper outline-none";

export function Sidebar(): ReactElement {
  return (
    <nav className="[grid-column:1] [grid-row:2/4] bg-ink pscroll flex flex-col py-4">
      <div className="px-4 pt-1 pb-3 font-display text-[10px] leading-none tracking-ultra uppercase">
        Navigation
      </div>
      {SECTIONS.map(({ to, icon: Icon, label }) => (
        <Link
          key={to}
          to={to}
          className={navBase}
          activeProps={{ "aria-current": "page" }}
          activeOptions={{ exact: to === "/" }}
        >
          <span aria-hidden="true" className="w-[1ch] hidden group-aria-[current=page]:inline">
            &gt;
          </span>
          <Icon className="size-4 shrink-0 block" />
          {label}
        </Link>
      ))}
      {/* A page of its own (squads/index.html), not a route: a plain link. */}
      <a href={SQUADS_URL} className={navBase}>
        <PixelIcon def={ACTION_TEAMS} className="size-4 shrink-0 block" />
        Team
      </a>
    </nav>
  );
}
