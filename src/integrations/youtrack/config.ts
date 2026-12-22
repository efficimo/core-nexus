import { z } from "zod";

/**
 * Which YouTrack to connect to: the user gives it when connecting, by the
 * form or by a pasted JSON (the same schema, the same normalisation). Only
 * configuration, never a secret: the OAuth client is public (PKCE), and its
 * secret, if Hub shows one, never reaches the browser.
 */

/**
 * The callback URL, under Vite's base path: in production
 * https://efficimo.github.io/core-nexus/youtrack/callback, in development
 * http://localhost:5173/youtrack/callback. Hub wants it exactly as declared.
 */
export function redirectUri(
  origin = typeof location === "undefined" ? "" : location.origin,
  base: string = import.meta.env?.BASE_URL ?? "/",
): string {
  return `${origin}${base.replace(/\/?$/, "/")}youtrack/callback`;
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * An instance URL, normalised: https (http only on localhost), no query or
 * fragment, no trailing slash. A path is kept: YouTrack Cloud and some
 * installs live under /youtrack.
 */
export const instanceUrlSchema = z
  .string()
  .trim()
  .min(1, "Required.")
  .transform((raw, ctx) => {
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      ctx.addIssue({
        code: "custom",
        message: "Not a URL (expected https://youtrack.example.com).",
      });
      return z.NEVER;
    }
    const local = LOCAL_HOSTS.has(url.hostname);
    if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
      ctx.addIssue({ code: "custom", message: "https:// required (http only on localhost)." });
      return z.NEVER;
    }
    if (url.search || url.hash) {
      ctx.addIssue({
        code: "custom",
        message: "No query or fragment: the instance's address only.",
      });
      return z.NEVER;
    }
    if (url.username || url.password) {
      ctx.addIssue({ code: "custom", message: "No credentials in the URL." });
      return z.NEVER;
    }
    return `${url.origin}${url.pathname}`.replace(/\/+$/, "");
  });

const clientIdSchema = z.string().trim().min(1, "Required.");

const FIELDS = ["version", "youtrackUrl", "clientId", "hubUrl"] as const;

/**
 * The configuration as a JSON file (to keep in a password vault, paste on
 * another machine): { "version": 1, "youtrackUrl", "clientId", "hubUrl"? }.
 * Strict: any other field is refused, a token or a secret above all.
 */
export const connectionConfigSchema = z
  .looseObject({
    version: z.literal(1, "Unknown or missing version: expected 1."),
    youtrackUrl: instanceUrlSchema,
    clientId: clientIdSchema,
    hubUrl: instanceUrlSchema.optional(),
  })
  .superRefine((value, ctx) => {
    for (const key of Object.keys(value)) {
      if ((FIELDS as readonly string[]).includes(key)) continue;
      ctx.addIssue({
        code: "custom",
        path: [key],
        message: /token|secret|password|key/i.test(key)
          ? "A secret has no place here: this file holds configuration only, and the app would store it."
          : `Unknown field (allowed: ${FIELDS.join(", ")}).`,
      });
    }
  })
  .transform(({ youtrackUrl, clientId, hubUrl }) =>
    hubUrl ? { youtrackUrl, clientId, hubUrl } : { youtrackUrl, clientId },
  );

export type InstanceConfig = z.output<typeof connectionConfigSchema>;

/** One problem, by field: `path` is Zod's, joined by dots ("" for the whole). */
export type ConfigIssue = { path: string; message: string };
export type ConfigResult =
  | { ok: true; config: InstanceConfig }
  | { ok: false; issues: ConfigIssue[] };

function result(input: unknown): ConfigResult {
  const parsed = connectionConfigSchema.safeParse(input);
  if (parsed.success) return { ok: true, config: parsed.data };
  return {
    ok: false,
    issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
  };
}

/** The form's two fields. */
export function parseConfigForm(form: { youtrackUrl: string; clientId: string }): ConfigResult {
  return result({ version: 1, ...form });
}

/** A pasted or imported JSON. */
export function parseConfigJson(text: string): ConfigResult {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, issues: [{ path: "", message: "Not valid JSON." }] };
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { ok: false, issues: [{ path: "", message: "Expected a JSON object." }] };
  }
  return result(value);
}

/** The JSON to copy or download (core-nexus-youtrack.json). */
export function exportConfig(config: InstanceConfig): string {
  return `${JSON.stringify({ version: 1, ...config }, null, 2)}\n`;
}

/** Hub's address: given, else {youtrackUrl}/hub (the Hub built into YouTrack). */
export function hubUrlOf(config: InstanceConfig): string {
  return config.hubUrl ?? `${config.youtrackUrl}/hub`;
}
