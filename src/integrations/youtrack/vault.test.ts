import assert from "node:assert/strict";
import { test } from "node:test";
import { RSAKeyPair } from "@efficimo/cipher";
import {
  ConnectionVault,
  connectionEntry,
  keyEntry,
  purgeConnection,
  type StoredConnection,
  unlockTokenKey,
} from "./vault";

const CONNECTION: StoredConnection = {
  youtrackUrl: "https://youtrack.example.test",
  clientId: "core-nexus",
  hub: { url: "https://youtrack.example.test/hub", scope: "svc-1" },
  refreshToken: "rt-1",
};

/** A Map with the Storage methods the vault uses. */
function memoryStorage() {
  const m = new Map<string, string>();
  return {
    map: m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

/** A user as users.json stores one: public key, private key locked by the password. */
async function makeUser(password: string) {
  const pair = await RSAKeyPair.generate();
  return { publicKey: pair.publicKey, locked: await pair.lockPrivateKey(password) };
}

/** Sign-in: the RSA pair rebuilt from the public key, the private key unlocked by the password. */
async function signIn(user: Awaited<ReturnType<typeof makeUser>>, password: string) {
  const pair = await RSAKeyPair.fromPublicKey(user.publicKey);
  await pair.unlockPrivateKey(user.locked, password);
  return pair;
}

test("the connection survives sign-out and sign-in, without OAuth", async () => {
  const storage = memoryStorage();
  const user = await makeUser("hunter2");

  let key: CryptoKey | null = await unlockTokenKey("kid-1", await signIn(user, "hunter2"), storage);
  assert.equal(key.extractable, false);
  await new ConnectionVault("kid-1", key, storage).save(CONNECTION);
  // Nothing in clear at rest: neither the token nor the instance.
  for (const v of storage.map.values()) {
    assert.ok(!v.includes("rt-1") && !v.includes("example.test"));
  }
  assert.ok(storage.map.has(keyEntry("kid-1")) && storage.map.has(connectionEntry("kid-1")));

  // Sign-out: the key in memory is forgotten.
  key = null;

  // Sign-in again: the password gives the RSA key, which gives the AES key.
  const again = await unlockTokenKey("kid-1", await signIn(user, "hunter2"), storage);
  const vault = new ConnectionVault("kid-1", again, storage);
  assert.deepEqual(await vault.load(), CONNECTION);

  // A new refresh token from Hub is re-encrypted over the old one.
  await vault.save({ ...CONNECTION, refreshToken: "rt-2" });
  assert.equal((await vault.load())?.refreshToken, "rt-2");
});

test("another user's key cannot read the connection, which is then erased", async () => {
  const storage = memoryStorage();
  const alice = await makeUser("a");
  const bob = await makeUser("b");
  const aliceKey = await unlockTokenKey("alice", await signIn(alice, "a"), storage);
  await new ConnectionVault("alice", aliceKey, storage).save(CONNECTION);
  // Bob's own entry: a different key.
  const bobKey = await unlockTokenKey("bob", await signIn(bob, "b"), storage);
  // Bob's key on Alice's entry: unreadable.
  const forged = new ConnectionVault("alice", bobKey, storage);
  assert.equal(await forged.load(), null);
  assert.equal(storage.map.has(connectionEntry("alice")), false);
  // Alice's wrapped key does not open with Bob's RSA key.
  await assert.rejects(unlockTokenKey("alice", await signIn(bob, "b"), storage));
});

test("disconnecting purges the user's YouTrack storage, and only theirs", async () => {
  const storage = memoryStorage();
  const alice = await makeUser("a");
  const bob = await makeUser("b");
  const aliceKey = await unlockTokenKey("alice", await signIn(alice, "a"), storage);
  const bobKey = await unlockTokenKey("bob", await signIn(bob, "b"), storage);
  await new ConnectionVault("alice", aliceKey, storage).save(CONNECTION);
  await new ConnectionVault("bob", bobKey, storage).save(CONNECTION);

  purgeConnection("alice", storage);

  // Alice: no connection left, only the wrapped key, which holds nothing of YouTrack.
  const aliceEntries = [...storage.map.keys()].filter((k) => k.includes("/alice/"));
  assert.deepEqual(aliceEntries, [keyEntry("alice")]);
  assert.equal(await new ConnectionVault("alice", aliceKey, storage).load(), null);
  // After signing in again: still nothing, no reconnection.
  const again = await unlockTokenKey("alice", await signIn(alice, "a"), storage);
  assert.equal(await new ConnectionVault("alice", again, storage).load(), null);
  // Bob untouched.
  assert.deepEqual(await new ConnectionVault("bob", bobKey, storage).load(), CONNECTION);
});
