import {
  ArchitectesIcon,
  CyclesIcon,
  DashboardIcon,
  DirectivesIcon,
  ImplantsIcon,
  SigilsIcon,
  SparksIcon,
} from "@core-nexus/components/icons/navIcons";
import { Rule } from "@core-nexus/ds";
import { useLocation } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { Footer } from "./Footer";
import { Sidebar } from "./Sidebar";
import { TopBar, type TopBarTag } from "./TopBar";

type Props = {
  children: ReactNode;
};

const ROUTE_TAGS: Record<string, TopBarTag[]> = {
  "/": [{ label: "Dashboard", icon: DashboardIcon }],
  "/architects": [{ label: "Architectes", icon: ArchitectesIcon }],
  "/sparks": [{ label: "Sparks", icon: SparksIcon }],
  "/implants": [{ label: "Implants", icon: ImplantsIcon }],
  "/sigils": [{ label: "Sigils", icon: SigilsIcon }],
  "/directives": [{ label: "Directives", icon: DirectivesIcon }],
  "/cycles": [{ label: "Cycles", icon: CyclesIcon }],
};

const NON_ROOT_KEYS = Object.keys(ROUTE_TAGS).filter((k) => k !== "/");

function resolveTags(pathname: string): TopBarTag[] | undefined {
  if (pathname === "/") return ROUTE_TAGS["/"];
  const key = NON_ROOT_KEYS.find((k) => pathname.startsWith(k));
  return key ? ROUTE_TAGS[key] : undefined;
}

/**
 * Layout: top bar, navigation, content, footer. The bands
 * are solid ink, edged by solid one --px rules; the content lets the page
 * background pattern show through.
 */
export function AppShell({ children }: Props): ReactElement {
  const { pathname } = useLocation();

  return (
    <div className="grid [grid-template-columns:var(--sidebar-w)_1fr] [grid-template-rows:var(--topbar-h)_1fr_var(--footer-h)] h-screen overflow-hidden">
      <TopBar tags={resolveTags(pathname)} />
      <Sidebar />
      <main className="[grid-column:2] [grid-row:2] relative overflow-hidden">
        {/* The key remounts the content on each route: scrolling restarts from the top.
            The transition name makes it the part that dither-fades between pages. */}
        <div
          key={pathname}
          className="absolute inset-0 pscroll p-[var(--content-p)] [view-transition-name:main]"
        >
          {children}
        </div>
      </main>
      <Footer />
      {/* Edges of the bands: solid rules, laid over the grid, above the bands. */}
      <Rule
        variant="solid"
        semantic={false}
        className="[grid-column:1/-1] [grid-row:1] self-end z-20"
      />
      <Rule
        variant="solid"
        orientation="vertical"
        semantic={false}
        className="[grid-column:1] [grid-row:2/4] justify-self-end z-20"
      />
      <Rule
        variant="solid"
        semantic={false}
        className="[grid-column:2] [grid-row:3] self-start z-20"
      />
    </div>
  );
}
