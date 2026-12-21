import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { digest, digestAll, encodeDigest, matchDigest, toHex } from "./core";

describe("digest", () => {
  test("known vectors for 'abc'", async () => {
    const all = await digestAll("abc", "hex");
    assert.equal(all["SHA-1"], "a9993e364706816aba3e25717850c26c9cd0d89d");
    assert.equal(
      all["SHA-256"],
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
    assert.equal(all["SHA-384"].slice(0, 16), "cb00753f45a35e8b");
    assert.equal(all["SHA-512"].slice(0, 16), "ddaf35a193617aba");
  });

  test("text goes through UTF-8; bytes are hashed as they are", async () => {
    const fromText = await digest("é", "SHA-256");
    const fromBytes = await digest(new Uint8Array([0xc3, 0xa9]), "SHA-256");
    assert.equal(toHex(fromText), toHex(fromBytes));
  });

  test("encodings", () => {
    const bytes = new Uint8Array([0, 171, 255]);
    assert.equal(encodeDigest(bytes, "hex"), "00abff");
    assert.equal(encodeDigest(bytes, "HEX"), "00ABFF");
    assert.equal(encodeDigest(bytes, "base64"), "AKv/");
  });
});

describe("matchDigest", () => {
  test("finds the algorithm whatever the case, spacing or encoding", async () => {
    const hex = await digestAll("abc", "hex");
    const b64 = await digestAll("abc", "base64");
    assert.equal(
      matchDigest(" BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD ", hex),
      "SHA-256",
    );
    assert.equal(matchDigest(b64["SHA-1"], hex), "SHA-1");
    assert.equal(matchDigest("deadbeef", hex), null);
    assert.equal(matchDigest("", hex), null);
  });
});
