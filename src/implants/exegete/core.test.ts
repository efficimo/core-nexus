import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { encodeBase64 } from "../code-kit/base64";
import { decodeJwt, humanDuration, timeClaims, validity } from "./core";

const b64 = (v: unknown) => encodeBase64(JSON.stringify(v), true);
const TOKEN = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: "duck", name: "Ç", iat: 1_700_000_000, exp: 1_700_003_600 })}.c2lnbmF0dXJl`;

describe("decodeJwt", () => {
  test("decodes header and payload, keeps the signature as is", () => {
    const r = decodeJwt(`Bearer ${TOKEN}\n`);
    assert.ok(r.ok);
    assert.deepEqual(r.value.header, { alg: "HS256", typ: "JWT" });
    assert.deepEqual(r.value.payload, {
      sub: "duck",
      name: "Ç",
      iat: 1_700_000_000,
      exp: 1_700_003_600,
    });
    assert.equal(r.value.signature, "c2lnbmF0dXJl");
  });

  test("an unsigned token (alg none, empty signature) still decodes", () => {
    const r = decodeJwt(`${b64({ alg: "none" })}.${b64({ a: 1 })}.`);
    assert.ok(r.ok && r.value.signature === "");
  });

  test("the shown text keeps the token's numbers and repeated claims", () => {
    const payload = '{"id":12345678901234567890,"v":1.0,"id":2}';
    const r = decodeJwt(`${b64({ alg: "none" })}.${encodeBase64(payload, true)}.`);
    assert.ok(r.ok);
    assert.equal(r.value.payloadText.replace(/\s/g, ""), payload);
    assert.equal(r.value.headerText, '{\n  "alg": "none"\n}');
    assert.deepEqual(r.value.duplicates, ["id"]);
  });

  test("tells what is wrong", () => {
    assert.deepEqual(decodeJwt(""), { ok: false, error: "Paste a token" });
    assert.deepEqual(decodeJwt("a.b"), {
      ok: false,
      error: "A JWT has 3 parts separated by dots, this one has 2",
    });
    const jwe = decodeJwt("a.b.c.d.e");
    assert.match(!jwe.ok ? jwe.error : "", /JWE/);
    const r = decodeJwt(`${b64({ alg: "HS256" })}.bm90IGpzb24.x`);
    assert.deepEqual(r, { ok: false, error: "Payload: not JSON once decoded" });
    assert.deepEqual(decodeJwt(`${b64([1])}.${b64({})}.x`), {
      ok: false,
      error: "Header: not a JSON object",
    });
  });
});

describe("time claims", () => {
  const payload = { iat: 1_700_000_000, nbf: 1_700_000_100, exp: 1_700_003_600 };

  test("reads iat, nbf and exp as dates", () => {
    assert.deepEqual(
      timeClaims(payload).map((c) => [c.claim, c.date.toISOString()]),
      [
        ["iat", "2023-11-14T22:13:20.000Z"],
        ["nbf", "2023-11-14T22:15:00.000Z"],
        ["exp", "2023-11-14T23:13:20.000Z"],
      ],
    );
    assert.deepEqual(timeClaims({ exp: "soon" }), []);
    assert.deepEqual(timeClaims("text"), []);
  });

  test("validity at a given instant", () => {
    const s = 1000;
    assert.deepEqual(validity(payload, 1_700_000_050 * s), { state: "not-yet", in: 50 * s });
    assert.deepEqual(validity(payload, 1_700_000_600 * s), { state: "valid", expiresIn: 3000 * s });
    assert.deepEqual(validity(payload, 1_700_003_601 * s), { state: "expired", since: 1 * s });
    assert.deepEqual(validity({}, 0), { state: "no-exp" });
  });

  test("a claim out of the range of dates is said so, not current", () => {
    assert.deepEqual(validity({ exp: 1e300 }, 0), { state: "out-of-range", claim: "exp" });
    assert.deepEqual(validity(JSON.parse('{"exp":1e400}'), 0), {
      state: "out-of-range",
      claim: "exp",
    });
    assert.deepEqual(validity({ nbf: 1e300, exp: 10 }, 0), { state: "out-of-range", claim: "nbf" });
  });

  test("durations read in two units", () => {
    assert.equal(humanDuration(3 * 86_400_000 + 4 * 3_600_000 + 5000), "3 d 4 h");
    assert.equal(humanDuration(2 * 3_600_000 + 30_000), "2 h");
    assert.equal(humanDuration(-125_000), "2 min 5 s");
    assert.equal(humanDuration(400), "0 s");
  });
});
