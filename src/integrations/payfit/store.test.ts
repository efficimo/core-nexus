import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { connectionEntry, PAYFIT, USER_ENTRY, unlockTokenKey, userIdOf } from "../session";
import { deferred, makeUser, memoryStorage, openTab, signIn, stub } from "../testing";
import { workerVault } from "./vault";

type Store = typeof import("./store");

const CONFIG = { workerUrl: "https://worker.example.test", token: "read" };
const user = await makeUser("a");
const rsa = await signIn(user, "a");
const id = await userIdOf(user.publicKey);
const entry = connectionEntry(PAYFIT, id);

let storage = memoryStorage();
beforeEach(() => {
  storage = memoryStorage();
  stub("localStorage", storage);
  stub("fetch", async () => Response.json(["Ada"]));
});

async function signedInTab() {
  const tab = await openTab<Store>(import.meta.resolve("./store.ts"));
  await tab.unlockPayfit(id, rsa);
  return tab;
}
const stored = async () =>
  workerVault(id, await unlockTokenKey(PAYFIT, id, rsa, storage), storage).load();

test("connecting checks the token, then seals; a refused token is not kept", async () => {
  const tab = await signedInTab();
  stub("fetch", async () => new Response("", { status: 401 }));
  await assert.rejects(tab.connectPayfit(CONFIG), /refused the token/);
  assert.equal(storage.map.has(entry), false);
  stub("fetch", async () => Response.json(["Ada"]));
  await tab.connectPayfit(CONFIG);
  assert.deepEqual(await stored(), CONFIG);
  assert.deepEqual(tab.payfitSnapshot().config, CONFIG);
});

test("the connection survives sign-out and sign-in", async () => {
  const tab = await signedInTab();
  await tab.connectPayfit(CONFIG);
  tab.lockPayfit();
  assert.deepEqual(tab.payfitSnapshot(), { status: "locked", config: null, workerUrl: null });
  assert.equal(storage.map.has(USER_ENTRY), false);
  await tab.unlockPayfit(id, rsa);
  assert.equal(tab.payfitSnapshot().status, "connected");
});

for (const [name, close] of [
  ["disconnect", (t: Store) => t.disconnectPayfit()],
  ["lock", (t: Store) => t.lockPayfit()],
] as const) {
  test(`${name} while connecting: nothing is kept`, async () => {
    const tab = await signedInTab();
    const asked = deferred<void>();
    const answer = deferred<Response>();
    stub("fetch", () => {
      asked.resolve();
      return answer.promise;
    });
    const connecting = tab.connectPayfit(CONFIG);
    await asked.promise;
    close(tab);
    answer.resolve(Response.json(["Ada"]));
    await assert.rejects(connecting, /changed meanwhile/);
    assert.equal(storage.map.has(entry), false);
    assert.equal(tab.payfitSnapshot().config, null);
  });
}

test("two tabs: connection, disconnection and sign-out reach the other", async () => {
  const [one, two] = [await signedInTab(), await signedInTab()];
  await two.connectPayfit(CONFIG);
  one.hear(entry, storage.getItem(entry));
  await new Promise((r) => setTimeout(r, 20));
  assert.deepEqual(one.payfitSnapshot().config, CONFIG);

  two.disconnectPayfit();
  one.hear(entry, null);
  assert.deepEqual(one.payfitSnapshot(), {
    status: "disconnected",
    config: null,
    workerUrl: CONFIG.workerUrl,
  });

  two.lockPayfit();
  one.hear(USER_ENTRY, null);
  assert.equal(one.payfitSnapshot().status, "locked");
});
