/** Where the sign-in does not lead back: itself, and Hub's return, whose code works once. */
const NOT_BACK = /^\/(login|youtrack\/callback)(\/|$)/;

/**
 * The page to open after the sign-in, as the address bar gives it: anyone
 * can write that link, so only a path of the app passes.
 */
export function returnPath(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.startsWith("/")) return undefined;
  const base = "https://app.invalid";
  if (!URL.canParse(value, base)) return undefined;
  const url = new URL(value, base);
  // "//evil", "/\evil": another origin once read by the browser.
  if (url.origin !== base || url.pathname.startsWith("//") || NOT_BACK.test(url.pathname)) {
    return undefined;
  }
  const path = url.pathname + url.search + url.hash;
  return path === "/" ? undefined : path;
}
