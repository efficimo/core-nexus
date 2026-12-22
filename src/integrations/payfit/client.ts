import { z } from "zod";
import type { WorkerConfig } from "./config";
import { type Absence, type Day, parseAbsences } from "./ics";

/**
 * The worker's routes, called from the browser (the worker answers CORS for
 * Core Nexus's origins). Tokens go in the Authorization header, never in a
 * URL: no history, no logs. The one exception is subscriptionUrl, built for
 * calendar apps, which cannot send a header.
 */

/** The worker answered, but not with what was asked; with the HTTP status. */
export class WorkerError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** The worker refused the read token: it changed, or was mistyped. */
export class WorkerAuthError extends WorkerError {
  constructor() {
    super("The worker refused the token: copy it again from the Vault.", 401);
  }
}

/** A team id, as the worker accepts it: lowercase letters, digits and dashes. */
export const TEAM_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;

/** The teams: id to members' names. */
export type Teams = Readonly<Record<string, readonly string[]>>;

async function call(
  config: WorkerConfig,
  path: string,
  init: RequestInit & { admin?: boolean } = {},
): Promise<Response> {
  const { admin, ...rest } = init;
  const token = admin ? config.adminToken : config.token;
  if (!token) throw new Error("Changing the teams needs the admin token: connect again with it.");
  let res: Response;
  try {
    res = await fetch(`${config.workerUrl}${path}`, {
      ...rest,
      headers: { ...rest.headers, Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error("The worker cannot be reached: network, or this origin is not allowed (CORS).");
  }
  if (res.status === 401) {
    if (admin) {
      throw new WorkerError(
        "The worker refused the admin token: copy it again from the Vault.",
        res.status,
      );
    }
    throw new WorkerAuthError();
  }
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 200);
    throw new WorkerError(
      `The worker answered ${res.status}${detail ? `: ${detail}` : "."}`,
      res.status,
    );
  }
  return res;
}

async function callJson<T>(config: WorkerConfig, path: string, schema: z.ZodType<T>): Promise<T> {
  const res = await call(config, path);
  const parsed = schema.safeParse(await res.json().catch(() => null));
  if (!parsed.success) {
    throw new WorkerError(
      "The worker's answer is not in the expected format: check its URL.",
      res.status,
    );
  }
  return parsed.data;
}

/** Every person of the feed, sorted. */
export function fetchPeople(config: WorkerConfig): Promise<string[]> {
  return callJson(config, "/people", z.array(z.string()));
}

/** Everyone's absences touching the days from `from` to `to`; the calendar filters by person. */
export async function fetchAbsences(
  config: WorkerConfig,
  range: { from: Day; to: Day },
): Promise<Absence[]> {
  const q = new URLSearchParams(range);
  return parseAbsences(await (await call(config, `/calendar.ics?${q}`)).text());
}

const teamsSchema = z.record(z.string(), z.array(z.string()));

/** The teams; none when the worker has no team storage (503). */
export async function fetchTeams(config: WorkerConfig): Promise<Teams> {
  try {
    return await callJson(config, "/teams", teamsSchema);
  } catch (e) {
    if (e instanceof WorkerError && e.status === 503) return {};
    throw e;
  }
}

/** Creates or replaces a team (admin token); the names the feed does not know, returned. */
export async function saveTeam(
  config: WorkerConfig,
  id: string,
  members: readonly string[],
): Promise<{ notInFeed: string[] }> {
  const res = await call(config, `/teams/${id}`, {
    admin: true,
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(members),
  });
  const body = z
    .object({ notInFeed: z.array(z.string()) })
    .safeParse(await res.json().catch(() => null));
  return { notInFeed: body.success ? body.data.notInFeed : [] };
}

/** Deletes a team (admin token). */
export async function deleteTeam(config: WorkerConfig, id: string): Promise<void> {
  await call(config, `/teams/${id}`, { admin: true, method: "DELETE" });
}

/**
 * The URL to subscribe to in a calendar app (Google, Outlook, Apple): the
 * token in `?token=`, the only way they have. It carries the token: copy it,
 * never show or log it, never share it outside the team.
 */
export function subscriptionUrl(
  config: WorkerConfig,
  what: { teams?: readonly string[]; people?: readonly string[]; name?: string },
): string {
  // A link that names nobody is everyone's: never what an empty choice means.
  if (what.teams?.length === 0 || what.people?.length === 0) {
    throw new Error("The link needs at least one team or one person.");
  }
  const q = new URLSearchParams({ token: config.token });
  if (what.teams?.length) q.set("team", what.teams.join(","));
  if (what.people?.length) q.set("people", what.people.join(","));
  q.set("name", what.name ?? "Absences PayFit");
  return `${config.workerUrl}/calendar.ics?${q}`;
}
