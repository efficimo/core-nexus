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
  const url = `${youtrackUrl()}/api/${path}?${new URLSearchParams({ fields, ...params })}`;
  const attempt = async (force: boolean) =>
    fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${await accessToken(force)}`,
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  let res = await attempt(false);
  if (res.status === 401) res = await attempt(true);
  if (!res.ok) throw new YouTrackError(`YouTrack answered HTTP ${res.status}.`, res.status);
  return schema.parse(await res.json());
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
