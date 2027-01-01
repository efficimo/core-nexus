import {
  ArchitectesIcon,
  CyclesIcon,
  DashboardIcon,
  DirectivesIcon,
  ImplantsIcon,
  SigilsIcon,
  SparksIcon,
} from "@core-nexus/components/icons/navIcons";
import type { LinkProps } from "@tanstack/react-router";
import type { ComponentType, SVGProps } from "react";

export type Section = {
  to: NonNullable<LinkProps["to"]>;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
};

/** The app's sections: the navigation, the top bar's tag and the page titles read them here. */
export const SECTIONS = [
  { to: "/", icon: DashboardIcon, label: "Dashboard" },
  { to: "/architects", icon: ArchitectesIcon, label: "Architects" },
  { to: "/sparks", icon: SparksIcon, label: "Sparks" },
  { to: "/implants", icon: ImplantsIcon, label: "Implants" },
  { to: "/sigils", icon: SigilsIcon, label: "Sigils" },
  { to: "/directives", icon: DirectivesIcon, label: "Directives" },
  { to: "/cycles", icon: CyclesIcon, label: "Cycles" },
] as const satisfies readonly Section[];

/** The public page of the team and its squads, next to the app. */
export const SQUADS_URL = `${import.meta.env.BASE_URL}squads/`;

/** The section a page belongs to, its sub-pages included. */
export function sectionOf(pathname: string): Section | undefined {
  const path = pathname.replace(/\/+$/, "") || "/";
  return SECTIONS.find(({ to }) => path === to || (to !== "/" && path.startsWith(`${to}/`)));
}
