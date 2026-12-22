import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { base64ToBytes, decodeBase64, encodeBase64 } from "../code-kit/base64";
import { decode, encode } from "./core";

describe("Base64", () => {
  test("encodes the UTF-8 bytes, standard and url-safe", () => {
    assert.equal(encodeBase64("héllo ✓"), "aMOpbGxvIOKckw==");
    assert.equal(encodeBase64("héllo ✓", true), "aMOpbGxvIOKckw");
    assert.equal(encodeBase64("??>"), "Pz8+");
    assert.equal(encodeBase64("??>", true), "Pz8-");
  });

  test("decodes either alphabet, with or without padding, ignoring line breaks", () => {
    assert.deepEqual(decodeBase64("aMOpbGxvIOKckw=="), { ok: true, value: "héllo ✓" });
    assert.deepEqual(decodeBase64("aMOpbGxv\nIOKckw"), { ok: true, value: "héllo ✓" });
    assert.deepEqual(decodeBase64("Pz8-"), { ok: true, value: "??>" });
  });

  test("large input does not overflow the stack", () => {
    const big = "x".repeat(300_000);
    assert.deepEqual(decodeBase64(encodeBase64(big)), { ok: true, value: big });
  });

  test("names what is wrong", () => {
    assert.deepEqual(base64ToBytes("ab*d"), {
      ok: false,
      error: 'Invalid character "*" at position 3',
    });
    assert.deepEqual(base64ToBytes("aMOp\nbG😀v"), {
      ok: false,
      error: 'Invalid character "😀" at line 2, column 3',
    });
    assert.deepEqual(base64ToBytes("ab cd*\n"), {
      ok: false,
      error: 'Invalid character "*" at position 6',
    });
    assert.equal(base64ToBytes("ab=cd").ok, false);
    assert.equal(base64ToBytes("abcde").ok, false);
    const bin = decodeBase64("/w==");
    assert.equal(bin.ok, false);
    assert.match(!bin.ok ? bin.error : "", /not UTF-8/);
  });
});

describe("URL", () => {
  test("component, full URL and form encodings", () => {
    const text = "a b&c=d/é?";
    assert.deepEqual(encode(text, "url-component"), {
      ok: true,
      value: "a%20b%26c%3Dd%2F%C3%A9%3F",
    });
    assert.deepEqual(encode(text, "url-full"), { ok: true, value: "a%20b&c=d/%C3%A9?" });
    assert.deepEqual(encode(text, "url-form"), { ok: true, value: "a+b%26c%3Dd%2F%C3%A9%3F" });
  });

  test("round trips, + as space only in form", () => {
    assert.deepEqual(decode("a+b%20c", "url-form"), { ok: true, value: "a b c" });
    assert.deepEqual(decode("a+b%20c", "url-component"), { ok: true, value: "a+b c" });
    assert.deepEqual(decode("%C3%A9", "url-full"), { ok: true, value: "é" });
  });

  test("malformed input fails with a reason", () => {
    assert.deepEqual(decode("100%", "url-component"), {
      ok: false,
      error: 'Malformed percent-encoding: "%" at position 4 is not followed by two hex digits',
    });
    const r = decode("%C3", "url-component");
    assert.match(!r.ok ? r.error : "", /not UTF-8/);
    assert.equal(encode("\uD800", "url-component").ok, false);
  });
});
