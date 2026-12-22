import assert from "node:assert/strict";
import { test } from "node:test";
import { connectionEntry, keyEntry, PAYFIT, unlockTokenKey, YOUTRACK } from "../session";
import { makeUser, memoryStorage, signIn } from "../testing";
import { type StoredWorker, workerVault } from "./vault";

const WORKER: StoredWorker = {
  workerUrl: "https://worker.example.test",
  token: "read-token",
  adminToken: "admin-token",
};

test("the worker's URL and tokens are kept sealed, and read back", async () => {
  const storage = memoryStorage();
  const rsa = await signIn(await makeUser("a"), "a");
  const key = await unlockTokenKey(PAYFIT, "u", rsa, storage);
  assert.equal(key.extractable, false);
  await workerVault("u", key, storage).save(WORKER);
  for (const v of storage.map.values()) assert.doesNotMatch(v, /example\.test|token/);
  const again = await unlockTokenKey(PAYFIT, "u", rsa, storage);
  assert.deepEqual(await workerVault("u", again, storage).load(), WORKER);
});

test("its key is not YouTrack's: one cannot read the other's connection", async () => {
  const storage = memoryStorage();
  const rsa = await signIn(await makeUser("a"), "a");
  const key = await unlockTokenKey(PAYFIT, "u", rsa, storage);
  const other = await unlockTokenKey(YOUTRACK, "u", rsa, storage);
  await workerVault("u", key, storage).save(WORKER);
  assert.equal(await workerVault("u", other, storage).load(), null);
  // Unreadable: erased, the key stays.
  assert.equal(storage.map.has(connectionEntry(PAYFIT, "u")), false);
  assert.ok(storage.map.has(keyEntry(PAYFIT, "u")));
});
