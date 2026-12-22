import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import {
  connectionEntry,
  keyEntry,
  USER_ENTRY,
  unlockTokenKey,
  userIdOf,
  YOUTRACK,
} from "../session";
import { deferred, makeUser, memoryStorage, openTab, signIn, stub } from "../testing";
import { connectionVault, type StoredConnection } from "./vault";

type Store = typeof import("./store");
const openStore = () => openTab<Store>(import.meta.resolve("./store.ts"));

const CONNECTION: StoredConnection = {
  youtrackUrl: "https://yt.example.test",
  clientId: "core-nexus",
  hub: { url: "https://yt.example.test/hub", scope: "svc-1" },
  refreshToken: "rt-1",
};
const PENDING = "#core-nexus/youtrack/pending";

const user = await makeUser("a");
const rsa = await signIn(user, "a");
const id = await userIdOf(user.publicKey);

let storage = memoryStorage();
let session = memoryStorage();

beforeEach(() => {
  storage = memoryStorage();
  session = memoryStorage();
  stub("localStorage", storage);
  stub("sessionStorage", session);
  stub("fetch", () => assert.fail("no request expected"));
});

async function vault() {
  return connectionVault(id, await unlockTokenKey(YOUTRACK, id, rsa, storage), storage);
}
const stored = async () => (await vault()).load();
const entry = connectionEntry(YOUTRACK, id);

/** A tab signed in, the connection already stored. */
async function connectedTab() {
  if (!storage.map.has(entry)) await (await vault()).save(CONNECTION);
  const tab = await openStore();
  await tab.unlockYouTrack(id, rsa);
  return tab;
}

const tokens = (access: string, refresh?: string) =>
  Response.json({ access_token: access, refresh_token: refresh, expires_in: 3600 });
const refused = () => Response.json({ error: "invalid_grant" }, { status: 400 });

/** Hub, giving a new refresh token each time and refusing a used one. */
function rotatingHub() {
  const seen: string[] = [];
  let live = 1;
  stub("fetch", async (_url: string, init: RequestInit) => {
    const token = new URLSearchParams(String(init.body)).get("refresh_token") ?? "";
    seen.push(token);
    if (token !== `rt-${live}`) return refused();
    live++;
    return tokens(`at-${live}`, `rt-${live}`);
  });
  return seen;
}

test("renewal: one request for concurrent callers, the new refresh token sealed", async () => {
  const seen = rotatingHub();
  const tab = await connectedTab();
  assert.deepEqual(await Promise.all([tab.accessToken(), tab.accessToken()]), ["at-2", "at-2"]);
  assert.equal(await tab.accessToken(), "at-2");
  assert.deepEqual(seen, ["rt-1"]);
  assert.equal((await stored())?.refreshToken, "rt-2");
  // The access token is in memory only.
  for (const v of storage.map.values()) assert.ok(!v.includes("at-2"));
});

test("revocation: the refresh token dropped, the instance kept", async () => {
  const tab = await connectedTab();
  stub("fetch", async () => refused());
  await assert.rejects(tab.accessToken(), /refused/);
  const { refreshToken: _, ...instanceOnly } = CONNECTION;
  assert.deepEqual(await stored(), instanceOnly);
  await assert.rejects(tab.accessToken(), /No YouTrack connection/);
  const { status, instance, error } = tab.youtrackSnapshot();
  assert.equal(status, "disconnected");
  assert.equal(instance?.youtrackUrl, CONNECTION.youtrackUrl);
  assert.match(error ?? "", /expired or was revoked/);
});

test("a failure that is not a refusal keeps the refresh token", async () => {
  const tab = await connectedTab();
  stub("fetch", async () => new Response("", { status: 503 }));
  await assert.rejects(tab.accessToken(), /503/);
  assert.equal((await stored())?.refreshToken, "rt-1");
});

for (const [name, close] of [
  ["disconnect", (t: Store) => t.disconnectYouTrack()],
  ["lock", (t: Store) => t.lockYouTrack()],
] as const) {
  test(`${name} during a renewal: its tokens are dropped`, async () => {
    const tab = await connectedTab();
    const asked = deferred<void>();
    const answer = deferred<Response>();
    stub("fetch", () => {
      asked.resolve();
      return answer.promise;
    });
    const renewal = tab.accessToken();
    await asked.promise;
    close(tab);
    answer.resolve(tokens("at-2", "rt-2"));
    await assert.rejects(renewal, /closed or replaced/);
    await assert.rejects(tab.accessToken(), /No YouTrack connection/);
    assert.throws(() => tab.youtrackUrl());
    // Disconnected: erased for good. Signed out: what is sealed stays, untouched.
    assert.equal((await stored())?.refreshToken, name === "lock" ? "rt-1" : undefined);
    assert.equal(storage.map.has(entry), name === "lock");
  });
}

test("signing in again forgets the access token", async () => {
  const seen = rotatingHub();
  const tab = await connectedTab();
  await tab.accessToken();
  await tab.unlockYouTrack(id, rsa);
  assert.equal(await tab.accessToken(), "at-3");
  assert.deepEqual(seen, ["rt-1", "rt-2"]);
});

test("two tabs: each renewal starts from the token the other stored", async () => {
  const seen = rotatingHub();
  const [one, two] = [await connectedTab(), await connectedTab()];
  assert.deepEqual((await Promise.all([one.accessToken(), two.accessToken()])).sort(), [
    "at-2",
    "at-3",
  ]);
  assert.deepEqual(seen, ["rt-1", "rt-2"]);
  assert.equal((await stored())?.refreshToken, "rt-3");
});

test("two tabs without Web Locks: a token renewed elsewhere is not marked revoked", async (t) => {
  const before = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  if (before) t.after(() => Object.defineProperty(globalThis, "navigator", before));
  stub("navigator", {});
  const tab = await connectedTab();
  stub("fetch", async () => {
    await (await vault()).save({ ...CONNECTION, refreshToken: "rt-2" });
    return refused();
  });
  await assert.rejects(tab.accessToken(), /renewed in another tab/);
  assert.equal((await stored())?.refreshToken, "rt-2");
  stub("fetch", async () => tokens("at-3", "rt-3"));
  assert.equal(await tab.accessToken(), "at-3");
});

test("two tabs: a disconnection reaches the other, even before its event", async () => {
  const [one, two] = [await connectedTab(), await connectedTab()];
  stub("fetch", async () => {
    two.disconnectYouTrack();
    return tokens("at-2", "rt-2");
  });
  await assert.rejects(one.accessToken(), /disconnected/);
  assert.equal(storage.map.has(entry), false);
  one.hear(entry, null);
  assert.throws(() => one.youtrackUrl());
});

test("two tabs: a renewal elsewhere keeps this one's access token", async () => {
  rotatingHub();
  const [one, two] = [await connectedTab(), await connectedTab()];
  assert.equal(await one.accessToken(), "at-2");
  await two.accessToken();
  one.hear(entry, storage.getItem(entry));
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(await one.accessToken(), "at-2");
});

test("two tabs: a sign-out locks the other", async () => {
  rotatingHub();
  const [one, two] = [await connectedTab(), await connectedTab()];
  await one.accessToken();
  two.lockYouTrack();
  assert.equal(storage.map.has(USER_ENTRY), false);
  one.hear(USER_ENTRY, null);
  await assert.rejects(one.accessToken(), /No YouTrack connection/);
});

test("a stored key that no longer opens: the connection is to be made again", async () => {
  await connectedTab();
  storage.setItem(keyEntry(YOUTRACK, id), "AAAA");
  const tab = await openStore();
  await tab.unlockYouTrack(id, rsa);
  const { status, error } = tab.youtrackSnapshot();
  assert.equal(status, "disconnected");
  assert.match(error ?? "", /could not be opened/);
});

test("callback: the code exchanged, the connection sealed", async () => {
  const tab = await openStore();
  await tab.unlockYouTrack(id, rsa);
  const { refreshToken: _, ...instance } = CONNECTION;
  session.setItem(PENDING, JSON.stringify({ ...instance, state: "s", verifier: "v" }));
  stub("location", { origin: "https://app.example.test" });
  stub("fetch", async () => tokens("at-1", "rt-1"));
  await tab.completeYouTrackCallback("?code=c&state=s");
  assert.equal(session.map.has(PENDING), false);
  assert.deepEqual(await stored(), CONNECTION);
  assert.equal(await tab.accessToken(), "at-1");
});

test("callback: a pending Hub that is not https is refused, the code not sent", async () => {
  for (const url of ["javascript:alert(1)//", "http://hub.example.test"]) {
    const tab = await openStore();
    await tab.unlockYouTrack(id, rsa);
    session.setItem(
      PENDING,
      JSON.stringify({ ...CONNECTION, hub: { url, scope: "s" }, state: "s", verifier: "v" }),
    );
    await tab.completeYouTrackCallback("?code=c&state=s");
    assert.equal(storage.map.has(entry), false);
    assert.match(tab.youtrackSnapshot().error ?? "", /request refused/);
  }
});

test("callback: a sign-out during the exchange keeps nothing", async () => {
  const tab = await openStore();
  await tab.unlockYouTrack(id, rsa);
  session.setItem(PENDING, JSON.stringify({ ...CONNECTION, state: "s", verifier: "v" }));
  stub("location", { origin: "https://app.example.test" });
  stub("fetch", async () => {
    tab.lockYouTrack();
    return tokens("at-1", "rt-1");
  });
  await tab.completeYouTrackCallback("?code=c&state=s");
  assert.equal(storage.map.has(entry), false);
});
