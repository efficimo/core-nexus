import type { z } from "zod";
import { accessToken, youtrackUrl } from "./store";

/** A YouTrack REST error, with the HTTP status. */
export class YouTrackError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function send<T>(
  method: "GET" | "POST",
  path: string,
  fields: string,
  schema: z.ZodType<T>,
  params: Record<string, string>,
  body?: unknown,
): Promise<T> {
  const query = new URLSearchParams({ fields, ...params });
  const attempt = async (force: boolean) => {
    const token = await accessToken(force);
    // The instance read with the token: never one connection's token to another's instance.
    return fetch(`${youtrackUrl()}/api/${path}?${query}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  };
  let res = await attempt(false);
  if (res.status === 401) res = await attempt(true);
  if (!res.ok) throw new YouTrackError(`YouTrack answered HTTP ${res.status}.`, res.status);
  const parsed = schema.safeParse(await res.json().catch(() => null));
  if (!parsed.success) {
    throw new YouTrackError("YouTrack's answer is not in the expected format.", res.status);
  }
  return parsed.data;
}

/**
 * GET {youtrack}/api/{path}: Bearer token, `fields` always explicit (without
 * it YouTrack answers empty objects), the answer checked by `schema`. On a
 * 401, one refresh and one more try.
 */
export function youtrackGet<T>(
  path: string,
  fields: string,
  schema: z.ZodType<T>,
  params: Record<string, string> = {},
): Promise<T> {
  return send("GET", path, fields, schema, params);
}

/**
 * POST, for the one write Core Nexus allows itself: subscribing to a board's
 * live events (live.ts). It creates a server-side subscription, changes no
 * issue. Anything else stays read only.
 */
export function youtrackSubscribe<T>(
  path: string,
  schema: z.ZodType<T>,
  body: unknown,
): Promise<T> {
  return send("POST", path, "ticket", schema, {}, body);
}
