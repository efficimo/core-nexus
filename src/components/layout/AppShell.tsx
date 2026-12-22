import { Rule } from "@core-nexus/ds";
import { type ReactElement, type ReactNode, useEffect, useRef } from "react";
import { Footer } from "./Footer";
import { sectionOf } from "./nav";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { usePage } from "./usePage";

type Props = {
  children: ReactNode;
};

/**
 * Layout: top bar, navigation, content, footer. The bands
 * are solid ink, edged by solid one --px rules; the content lets the page
 * background pattern show through.
 */
export function AppShell({ children }: Props): ReactElement {
  const { pathname, unknown } = usePage();
  const section = unknown ? undefined : sectionOf(pathname);

  // Another page: the focus goes to it, not lost with the link that was
  // followed; unless the page took it for one of its fields.
  const main = useRef<HTMLElement>(null);
  const shown = useRef(pathname);
  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    if (!main.current?.contains(document.activeElement)) main.current?.focus();
  }, [pathname]);

  return (
    <div className="grid [grid-template-columns:var(--sidebar-w)_1fr] [grid-template-rows:var(--topbar-h)_1fr_var(--footer-h)] h-screen overflow-hidden">
      <TopBar tags={section && [section]} />
      <Sidebar />
      <main
        ref={main}
        tabIndex={-1}
        className="[grid-column:2] [grid-row:2] relative overflow-hidden outline-none"
      >
        <h1 className="sr-only">{section?.label ?? "Core Nexus"}</h1>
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
