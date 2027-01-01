import { Frame } from "@core-nexus/ds";
import type { ReactElement, ReactNode } from "react";

/** A link in the shape of the compact Button. */
export function LinkButton({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}): ReactElement {
  return (
    <Frame as="a" href={href} height={8} className="pbtn pbtn-mini">
      <span>{children}</span>
    </Frame>
  );
}
