import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { generate, inspectUuid, styleUuid, uuidV4, uuidV7 } from "./core";

const zeros = (n: number) => new Uint8Array(n);
const ones = (n: number) => new Uint8Array(n).fill(0xff);

describe("generate", () => {
  test("v4: version and variant bits over the random bytes", () => {
    assert.equal(uuidV4(zeros), "00000000-0000-4000-8000-000000000000");
    assert.equal(uuidV4(ones), "ffffffff-ffff-4fff-bfff-ffffffffffff");
    assert.match(uuidV4(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  test("v7: 48 bits of Unix ms first, so it sorts by time", () => {
    const t = Date.UTC(2024, 2, 1, 9, 0, 0);
    assert.equal(uuidV7(t, zeros), "018df93d-e680-7000-8000-000000000000");
    assert.ok(uuidV7(t, ones) < uuidV7(t + 1, zeros));
  });

  test("batches", () => {
    const list = generate("v4", 50, 0);
    assert.equal(list.length, 50);
    assert.equal(new Set(list).size, 50);
    assert.ok(generate("v7", 3, 1000).every((u) => u.startsWith("00000000-03e8-7")));
  });

  test("styles", () => {
    const u = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b";
    assert.equal(
      styleUuid(u, { upper: true, hyphens: false, braces: true }),
      "{0190A1B2C3D47E5F8A9B0C1D2E3F4A5B}",
    );
    assert.equal(styleUuid(u, { upper: false, hyphens: true, braces: false }), u);
  });
});

describe("inspectUuid", () => {
  test("any spelling; version, variant and v7 time", () => {
    const r = inspectUuid(" {018DF93DE68070008000000000000000} ");
    assert.ok(r.ok);
    assert.equal(r.canonical, "018df93d-e680-7000-8000-000000000000");
    assert.equal(r.version, 7);
    assert.equal(r.variant, "RFC 9562");
    assert.equal(r.time?.toISOString(), "2024-03-01T09:00:00.000Z");
    const urn = inspectUuid("urn:uuid:f47ac10b-58cc-4372-a567-0e02b2c3d479");
    assert.ok(urn.ok && urn.version === 4 && urn.time === undefined);
  });

  test("v1 and v6 time, nil and max, invalid", () => {
    // RFC 9562 test vectors (appendix A): 2022-02-22T19:22:22Z.
    const v1 = inspectUuid("C232AB00-9414-11EC-B3C8-9F6BDECED846");
    assert.ok(v1.ok && v1.version === 1);
    assert.equal(v1.ok && v1.time?.toISOString(), "2022-02-22T19:22:22.000Z");
    const v6 = inspectUuid("1EC9414C-232A-6B00-B3C8-9F6BDECED846");
    assert.equal(v6.ok && v6.time?.toISOString(), "2022-02-22T19:22:22.000Z");
    assert.equal(inspectUuid("00000000-0000-0000-0000-000000000000").ok && "nil", "nil");
    const max = inspectUuid("FFFFFFFF-FFFF-FFFF-FFFF-FFFFFFFFFFFF");
    assert.ok(max.ok && max.special === "max");
    assert.deepEqual(inspectUuid("not-a-uuid"), {
      ok: false,
      error: "Not a UUID: 32 hex digits expected",
    });
  });
});
