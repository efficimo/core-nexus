import type { ReactElement } from "react";

export function Footer(): ReactElement {
  return (
    <footer className="plabel-xs [grid-column:2] [grid-row:3] flex items-center justify-between gap-4 px-6 bg-ink leading-none">
      <span>Hold the Zero Line · Fix the irreparable</span>
      <span>build {__APP_VERSION__}</span>
    </footer>
  );
}
