import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { z } from "zod";
import { unlockTokenKey, userIdOf, YOUTRACK } from "../session";
import { makeUser, memoryStorage, signIn, stub } from "../testing";
import { YouTrackError, youtrackGet } from "./client";
import { unlockYouTrack } from "./store";
import { connectionVault } from "./vault";

const user = await makeUser("a");
const rsa = await signIn(user, "a");
const id = await userIdOf(user.publicKey);

/** The bearer tokens the API saw, and how many renewals Hub did. */
let bearers: string[] = [];
let renewals = 0;

function youtrack(api: (bearer: string) => Response) {
  stub("fetch", async (url: string, init: RequestInit) => {
    if (url.includes("/oauth2/token")) {
      renewals++;
      return Response.json({ access_token: `at-${renewals}`, refresh_token: `rt-${renewals}` });
    }
    const bearer = new Headers(init.headers).get("Authorization") ?? "";
    bearers.push(bearer);
    return api(bearer);
  });
}

beforeEach(async () => {
  bearers = [];
  renewals = 0;
  const storage = memoryStorage();
  stub("localStorage", storage);
  const key = await unlockTokenKey(YOUTRACK, id, rsa, storage);
  await connectionVault(id, key, storage).save({
    youtrackUrl: "https://yt.example.test",
    clientId: "c",
    hub: { url: "https://yt.example.test/hub", scope: "s" },
    refreshToken: "rt-0",
  });
  await unlockYouTrack(id, rsa);
});

const get = () => youtrackGet("agiles", "id", z.array(z.string()));

test("a 401: one renewal, then a second try", async () => {
  youtrack((b) =>
    b === "Bearer at-2" ? Response.json(["ok"]) : new Response("", { status: 401 }),
  );
  assert.deepEqual(await get(), ["ok"]);
  assert.deepEqual(bearers, ["Bearer at-1", "Bearer at-2"]);
  assert.equal(renewals, 2);
});

test("a second 401 is an error, not a third try", async () => {
  youtrack(() => new Response("", { status: 401 }));
  await assert.rejects(get(), (e) => e instanceof YouTrackError && e.status === 401);
  assert.equal(bearers.length, 2);
});

test("an unexpected answer is an error in words, not Zod's JSON", async () => {
  for (const body of ['{"a":1}', "<html>"]) {
    youtrack(() => new Response(body));
    await assert.rejects(get(), /not in the expected format/);
  }
});
