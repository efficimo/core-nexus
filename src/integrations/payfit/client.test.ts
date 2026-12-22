import assert from "node:assert/strict";
import { test } from "node:test";
import { stub } from "../testing";
import {
  deleteTeam,
  fetchPeople,
  fetchTeams,
  saveTeam,
  WorkerAuthError,
  WorkerError,
} from "./client";

const READ = { workerUrl: "https://worker.example.test", token: "read" };
const ADMIN = { ...READ, adminToken: "admin" };

/** The worker's next answers; the requests it saw. */
function worker(answer: () => Response) {
  const seen: { url: string; bearer: string | null }[] = [];
  stub("fetch", async (url: string, init: RequestInit) => {
    seen.push({ url, bearer: new Headers(init.headers).get("Authorization") });
    return answer();
  });
  return seen;
}

test("the token goes in the header, never in the URL", async () => {
  const seen = worker(() => Response.json(["Ada"]));
  assert.deepEqual(await fetchPeople(READ), ["Ada"]);
  assert.deepEqual(seen, [{ url: "https://worker.example.test/people", bearer: "Bearer read" }]);
});

test("401: the read token refused is told apart from the admin token refused", async () => {
  worker(() => new Response("", { status: 401 }));
  await assert.rejects(fetchPeople(READ), WorkerAuthError);
  await assert.rejects(
    deleteTeam(ADMIN, "x"),
    (e) => e instanceof WorkerError && !(e instanceof WorkerAuthError) && e.status === 401,
  );
});

test("503: no team storage means no teams, for the teams only", async () => {
  worker(() => new Response("no storage", { status: 503 }));
  assert.deepEqual(await fetchTeams(READ), {});
  await assert.rejects(fetchPeople(READ), (e) => e instanceof WorkerError && e.status === 503);
  // The status counts, not the words.
  worker(() => new Response("The worker answered 503", { status: 500 }));
  await assert.rejects(fetchTeams(READ), (e) => e instanceof WorkerError && e.status === 500);
});

test("admin: its own token, and no request without one", async () => {
  const seen = worker(() => Response.json({ notInFeed: ["Bob"] }));
  assert.deepEqual(await saveTeam(ADMIN, "x", ["Bob"]), { notInFeed: ["Bob"] });
  assert.equal(seen[0]?.bearer, "Bearer admin");
  await assert.rejects(saveTeam(READ, "x", []), /needs the admin token/);
  assert.equal(seen.length, 1);
});

test("an unexpected answer is an error in words, not Zod's JSON", async () => {
  for (const body of ['{"a":1}', "<html>"]) {
    worker(() => new Response(body));
    await assert.rejects(fetchPeople(READ), /not in the expected format/);
  }
});
