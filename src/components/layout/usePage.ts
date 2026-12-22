import { useMatches } from "@tanstack/react-router";

export type Page = {
  pathname: string;
  /** No route has this address. */
  unknown: boolean;
};

/**
 * The page on screen. Not useLocation: that one changes as soon as a
 * navigation starts, while the page before stays until the next one has its
 * data.
 */
export function usePage(): Page {
  const pathname = useMatches({ select: (matches) => matches.at(-1)?.pathname ?? "/" });
  const unknown = useMatches({ select: (matches) => matches.length < 2 });
  return { pathname, unknown };
}
