/**
 * A link field shown short: a merge request as its number (GitLab "!42",
 * GitHub "#42"), with the link on it; any other URL as its host. Not a
 * URL: undefined (the value is shown as it is).
 */
export function linkLabel(value: string): string | undefined {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return undefined;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
  const gitlab = /\/-\/merge_requests\/(\d+)(?:\/|$)/.exec(url.pathname);
  if (gitlab) return `!${gitlab[1]}`;
  const github = /\/pull\/(\d+)(?:\/|$)/.exec(url.pathname);
  if (github) return `#${github[1]}`;
  return url.host;
}
