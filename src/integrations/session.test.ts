import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import {
  connectionEntry,
  keyEntry,
  SealedVault,
  unlockOrRenewTokenKey,
  unlockTokenKey,
  userIdOf,
  YOUTRACK,
} from "./session";
import { makeUser, memoryStorage, signIn } from "./testing";

const vaultOf = (id: string, key: CryptoKey, storage: ReturnType<typeof memoryStorage>) =>
  new SealedVault(YOUTRACK, id, key, z.string(), storage);

test("user id: RFC 7638's example thumbprint, cut to 128 bits", async () => {
  const id = await userIdOf({
    kty: "RSA",
    n: "0vx7agoebGcQSuuPiLJXZptN9nndrQmbXEps2aiAFbWhM78LhWx4cbbfAAtVT86zwu1RK7aPFFxuhDR1L6tSoc_BJECPebWKRXjBZCiFV4n3oknjhMstn64tZ_2W-5JsGY4Hc5n9yBXArwl93lqt7_RN5w6Cf0h4QyQ5v-65YGjQR0_FDW2QvzqY368QQMicAtaSqzs8KJZgnYb9c7d0zgdAZHzu6qMQvRL5hajrn1n91CbOpbISD08qNLyrdkt-bFTWhAI4vMQFh6WeZu0fM4lFd2NcRwr3XPksINHaQ-G_xBniIqbw0Ls1jF44-csFCur-kEgU8awapJzKnqDKgw",
    e: "AQAB",
    alg: "RS256",
  });
  assert.equal(id, "NzbLsXh8uDCcd-6MNwXF4Q");
});

test("user id: the user's own, whatever else the JWK says", async () => {
  const [alice, bob] = await Promise.all([makeUser("a"), makeUser("b")]);
  const id = await userIdOf(alice.publicKey);
  assert.match(id, /^[A-Za-z0-9_-]{22}$/);
  assert.equal(await userIdOf({ ...alice.publicKey, key_ops: [], ext: false }), id);
  assert.notEqual(await userIdOf(bob.publicKey), id);
  await assert.rejects(userIdOf({ kty: "EC" }));
});

test("a stored key that does not open is replaced, with the connection it sealed", async () => {
  const storage = memoryStorage();
  const rsa = await signIn(await makeUser("a"), "a");
  const key = await unlockTokenKey(YOUTRACK, "u", rsa, storage);
  await vaultOf("u", key, storage).save("kept");
  assert.equal((await unlockOrRenewTokenKey(YOUTRACK, "u", rsa, storage)).lost, false);
  assert.equal(await vaultOf("u", key, storage).load(), "kept");

  storage.setItem(keyEntry(YOUTRACK, "u"), "AAAA");
  const renewed = await unlockOrRenewTokenKey(YOUTRACK, "u", rsa, storage);
  assert.equal(renewed.lost, true);
  assert.equal(renewed.key.extractable, false);
  assert.equal(storage.map.has(connectionEntry(YOUTRACK, "u")), false);
  // The next sign-in opens the new key.
  await vaultOf("u", renewed.key, storage).save("again");
  const next = await unlockOrRenewTokenKey(YOUTRACK, "u", rsa, storage);
  assert.equal(next.lost, false);
  assert.equal(await vaultOf("u", next.key, storage).load(), "again");
});

test("a save given up by its check writes nothing", async () => {
  const storage = memoryStorage();
  const key = await unlockTokenKey(YOUTRACK, "u", await signIn(await makeUser("a"), "a"), storage);
  await assert.rejects(
    vaultOf("u", key, storage).save("late", () => {
      throw new Error("closed");
    }),
    /closed/,
  );
  assert.equal(storage.map.has(connectionEntry(YOUTRACK, "u")), false);
});
