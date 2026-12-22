import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, test } from "node:test";
import { AESVault, FileCipher, RSAKeyPair } from "@efficimo/cipher";
import { keyPaths, loadUsers, restoreMasterKey, rotateMasterKey } from "./masterKey";

const EMAIL = "a@example.test";
const PASSWORD = "test-only";
let root: string;

const read = (file: string) => readFileSync(file, "utf-8").trim();
const enc = (name: string) => join(keyPaths(root).dataDir, name);

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), "master-key-"));
  const paths = keyPaths(root);
  mkdirSync(paths.dataDir, { recursive: true });
  const vault = await AESVault.generate();
  const pair = await RSAKeyPair.generate();
  const { salt, iv, wrappedKey } = await pair.lockPrivateKey(PASSWORD);
  const user = {
    kid: "old",
    publicKey: pair.publicKey,
    salt,
    iv,
    encryptedPrivateKey: wrappedKey,
    wrappedMasterKey: await pair.wrapKey(vault),
  };
  writeFileSync(paths.key, await vault.export());
  writeFileSync(paths.users, JSON.stringify({ [EMAIL]: user }));
  writeFileSync(paths.masterPub, JSON.stringify({ kid: "old", created: "2026-01-01" }));
  writeFileSync(enc("a.json.enc"), await FileCipher.from(vault).encrypt('{"a":1}'));
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("rotateMasterKey", () => {
  test("the data and the user open with the new key, the old key is kept", async () => {
    const paths = keyPaths(root);
    const old = read(paths.key);
    const { kid } = await rotateMasterKey(root);

    const key = read(paths.key);
    assert.notEqual(key, old);
    assert.equal(read(paths.backup("old")), old);
    assert.equal(JSON.parse(read(paths.masterPub)).kid, kid);
    assert.equal(loadUsers(root)[EMAIL]?.kid, kid);
    const file = FileCipher.from(await AESVault.import(key));
    assert.equal(await file.decrypt(read(enc("a.json.enc"))), '{"a":1}');

    // The password alone gives the new key back.
    rmSync(paths.key);
    await restoreMasterKey(root, EMAIL, PASSWORD);
    assert.equal(read(paths.key), key);
  });

  test("a file the key does not open stops it, nothing is written", async () => {
    const paths = keyPaths(root);
    const other = FileCipher.from(await AESVault.generate());
    writeFileSync(enc("b.json.enc"), await other.encrypt("{}"));
    const files = [paths.key, paths.users, paths.masterPub, enc("a.json.enc"), enc("b.json.enc")];
    const before = files.map(read);

    await assert.rejects(rotateMasterKey(root), /b\.json\.enc/);
    assert.deepEqual(files.map(read), before);
  });
});

test("restoreMasterKey: a wrong password leaves the key file alone", async () => {
  const before = read(keyPaths(root).key);
  await assert.rejects(restoreMasterKey(root, EMAIL, "wrong"), /incorrect/);
  assert.equal(read(keyPaths(root).key), before);
});
