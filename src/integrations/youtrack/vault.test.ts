import assert from "node:assert/strict";
import { test } from "node:test";
import {
  connectionEntry as connectionEntryOf,
  type EntryStorage,
  keyEntry as keyEntryOf,
  unlockTokenKey as unlock,
  userIdOf,
  YOUTRACK,
} from "../session";
import { makeUser, memoryStorage, signIn } from "../testing";
import { connectionVault, type StoredConnection } from "./vault";

const keyEntry = (id: string) => keyEntryOf(YOUTRACK, id);
const connectionEntry = (id: string) => connectionEntryOf(YOUTRACK, id);
const unlockTokenKey = (id: string, rsa: Parameters<typeof unlock>[2], storage: EntryStorage) =>
  unlock(YOUTRACK, id, rsa, storage);

const CONNECTION: StoredConnection = {
  youtrackUrl: "https://youtrack.example.test",
  clientId: "core-nexus",
  hub: { url: "https://youtrack.example.test/hub", scope: "svc-1" },
  refreshToken: "rt-1",
};

test("the connection survives sign-out and sign-in, without OAuth", async () => {
  const storage = memoryStorage();
  const user = await makeUser("hunter2");
  const id = await userIdOf(user.publicKey);

  let key: CryptoKey | null = await unlockTokenKey(id, await signIn(user, "hunter2"), storage);
  assert.equal(key.extractable, false);
  await connectionVault(id, key, storage).save(CONNECTION);
  // Nothing in clear at rest: neither the token nor the instance.
  for (const v of storage.map.values()) {
    assert.ok(!v.includes("rt-1") && !v.includes("example.test"));
  }
  assert.ok(storage.map.has(keyEntry(id)) && storage.map.has(connectionEntry(id)));

  // Sign-out: the key in memory is forgotten.
  key = null;

  // Sign-in again: the password gives the RSA key, which gives the AES key.
  const again = await unlockTokenKey(id, await signIn(user, "hunter2"), storage);
  const vault = connectionVault(id, again, storage);
  assert.deepEqual(await vault.load(), CONNECTION);

  // A new refresh token from Hub is re-encrypted over the old one.
  await vault.save({ ...CONNECTION, refreshToken: "rt-2" });
  assert.equal((await vault.load())?.refreshToken, "rt-2");
});

test("another user's key cannot read the connection, which is then erased", async () => {
  const storage = memoryStorage();
  const alice = await makeUser("a");
  const aliceId = await userIdOf(alice.publicKey);
  const bob = await makeUser("b");
  const bobId = await userIdOf(bob.publicKey);
  const aliceKey = await unlockTokenKey(aliceId, await signIn(alice, "a"), storage);
  await connectionVault(aliceId, aliceKey, storage).save(CONNECTION);
  // Bob's own entry: a different key.
  const bobKey = await unlockTokenKey(bobId, await signIn(bob, "b"), storage);
  // Bob's key on Alice's entry: unreadable.
  const forged = connectionVault(aliceId, bobKey, storage);
  assert.equal(await forged.load(), null);
  assert.equal(storage.map.has(connectionEntry(aliceId)), false);
  // Alice's wrapped key does not open with Bob's RSA key.
  await assert.rejects(unlockTokenKey(aliceId, await signIn(bob, "b"), storage));
});

test("disconnecting purges the user's YouTrack storage, and only theirs", async () => {
  const storage = memoryStorage();
  const alice = await makeUser("a");
  const aliceId = await userIdOf(alice.publicKey);
  const bob = await makeUser("b");
  const bobId = await userIdOf(bob.publicKey);
  const aliceKey = await unlockTokenKey(aliceId, await signIn(alice, "a"), storage);
  const bobKey = await unlockTokenKey(bobId, await signIn(bob, "b"), storage);
  await connectionVault(aliceId, aliceKey, storage).save(CONNECTION);
  await connectionVault(bobId, bobKey, storage).save(CONNECTION);

  connectionVault(aliceId, aliceKey, storage).clear();

  // Alice: no connection left, only the wrapped key, which holds nothing of YouTrack.
  const aliceEntries = [...storage.map.keys()].filter((k) => k.includes(`/${aliceId}/`));
  assert.deepEqual(aliceEntries, [keyEntry(aliceId)]);
  assert.equal(await connectionVault(aliceId, aliceKey, storage).load(), null);
  // After signing in again: still nothing, no reconnection.
  const again = await unlockTokenKey(aliceId, await signIn(alice, "a"), storage);
  assert.equal(await connectionVault(aliceId, again, storage).load(), null);
  // Bob untouched.
  assert.deepEqual(await connectionVault(bobId, bobKey, storage).load(), CONNECTION);
});
