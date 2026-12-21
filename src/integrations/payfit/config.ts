import { z } from "zod";

/**
 * The connection to the payfit-ics-filter worker: its URL and its access
 * token. Nothing of it is in the source: each person gives both when
 * connecting, by the form or by a pasted JSON (the same schema, the same
 * normalisation), and they are kept sealed by the person's key (vault.ts),
 * like the YouTrack connection.
 *
 * Unlike YouTrack's, this JSON holds secrets: the worker has no public
 * client, its token is the configuration. It is meant to live in the
 * team's Vault and be pasted from there. Two forms: with `adminToken`, the
 * worker's administration token (it changes the teams), or without, read
 * only.
 */

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** The worker's URL, normalised: https (http only on localhost), no query, no trailing slash. */
const workerUrlSchema = z
  .string("Required.")
  .trim()
  .min(1, "Required.")
  .transform((raw, ctx) => {
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      ctx.addIssue({ code: "custom", message: "Enter the worker's full URL, https://…" });
      return z.NEVER;
    }
    const local = LOCAL_HOSTS.has(url.hostname);
    if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
      ctx.addIssue({ code: "custom", message: "Use https (http only on localhost)." });
      return z.NEVER;
    }
    if (url.search || url.hash || url.username || url.password) {
      ctx.addIssue({
        code: "custom",
        message: "The worker's address only: no query, fragment or credentials.",
      });
      return z.NEVER;
    }
    return `${url.origin}${url.pathname}`.replace(/\/+$/, "");
  });

const tokenSchema = z
  .string("Required.")
  .trim()
  .min(1, "Paste the access token from the Vault.")
  .refine((t) => !/\s/.test(t), "A token has no spaces.");

const adminTokenSchema = z
  .string("A token is a string.")
  .trim()
  .min(1, "Leave the field out rather than empty.")
  .refine((t) => !/\s/.test(t), "A token has no spaces.");

const FIELDS = ["version", "workerUrl", "token", "adminToken"] as const;

/**
 * The configuration as JSON: { "version": 1, "workerUrl", "token",
 * "adminToken"? }. Strict: any other field is refused.
 */
export const workerConfigSchema = z
  .looseObject({
    version: z.literal(1, "Unknown or missing version: expected 1."),
    workerUrl: workerUrlSchema,
    token: tokenSchema,
    adminToken: adminTokenSchema.optional(),
  })
  .superRefine((value, ctx) => {
    for (const key of Object.keys(value)) {
      if ((FIELDS as readonly string[]).includes(key)) continue;
      ctx.addIssue({
        code: "custom",
        path: [key],
        message: `Unknown field (allowed: ${FIELDS.join(", ")}).`,
      });
    }
  })
  .transform(({ workerUrl, token, adminToken }) =>
    adminToken ? { workerUrl, token, adminToken } : { workerUrl, token },
  );

export type WorkerConfig = z.output<typeof workerConfigSchema>;

/** One problem, by field: `path` is Zod's, joined by dots ("" for the whole). */
export type WorkerConfigIssue = { readonly path: string; readonly message: string };

export type WorkerConfigResult =
  | { ok: true; config: WorkerConfig }
  | { ok: false; issues: WorkerConfigIssue[] };

function result(input: unknown): WorkerConfigResult {
  const parsed = workerConfigSchema.safeParse(input);
  if (parsed.success) return { ok: true, config: parsed.data };
  return {
    ok: false,
    issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
  };
}

/** The form's fields; an empty admin token is none. */
export function parseWorkerConfig(form: {
  workerUrl: string;
  token: string;
  adminToken?: string;
}): WorkerConfigResult {
  const { adminToken, ...rest } = form;
  return result({ version: 1, ...rest, ...(adminToken?.trim() ? { adminToken } : {}) });
}

/** A pasted JSON. */
export function parseWorkerConfigJson(text: string): WorkerConfigResult {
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

/** The JSON of a configuration, as the Vault keeps it. */
export function exportWorkerConfig(config: WorkerConfig): string {
  return `${JSON.stringify({ version: 1, ...config }, null, 2)}\n`;
}
