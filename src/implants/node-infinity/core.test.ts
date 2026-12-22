import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { describeInstant, guessUnit, isoInZone, offset, parseInstant, relative } from "./core";

const NOW = Date.UTC(2024, 2, 1, 9, 0, 0); // 2024-03-01T09:00:00Z

describe("parseInstant", () => {
  test("guesses the unit from the size of the number", () => {
    assert.equal(guessUnit(1_709_283_600), "s");
    assert.equal(guessUnit(1_709_283_600_000), "ms");
    assert.equal(guessUnit(1_709_283_600_000_000), "µs");
    assert.equal(guessUnit(1.7e18), "ns");
    assert.deepEqual(parseInstant("1709283600", NOW), { ok: true, value: { ms: NOW, read: "s" } });
    assert.deepEqual(parseInstant("1709283600123", NOW), {
      ok: true,
      value: { ms: NOW + 123, read: "ms" },
    });
    assert.deepEqual(parseInstant("1709283600123456789", NOW), {
      ok: true,
      value: { ms: NOW + 123, read: "ns" },
    });
  });

  test("the digits below the second are exact, the ones below the ms dropped", () => {
    const ms = (text: string, unit?: "s" | "ms" | "µs" | "ns") => {
      const r = parseInstant(text, 0, unit);
      return r.ok ? r.value.ms : r.error;
    };
    assert.equal(ms("1709283600.123"), NOW + 123);
    assert.equal(ms("1709283600.1239"), NOW + 123);
    assert.equal(ms("1709283600.5"), NOW + 500);
    assert.equal(ms("-1.001"), -1001);
    assert.equal(ms("12.9", "ms"), 12);
    assert.equal(ms("999", "µs"), 0);
    assert.equal(ms("-999", "ns"), 0);
  });

  test("a forced unit wins; negatives are before 1970", () => {
    assert.deepEqual(parseInstant("1709283600", NOW, "ms"), {
      ok: true,
      value: { ms: 1_709_283_600, read: "ms" },
    });
    assert.deepEqual(parseInstant("-86400", NOW), {
      ok: true,
      value: { ms: -86_400_000, read: "s" },
    });
  });

  test("dates and now", () => {
    assert.deepEqual(parseInstant("2024-03-01T10:00:00+01:00", 0), {
      ok: true,
      value: { ms: NOW, read: "date" },
    });
    assert.deepEqual(parseInstant(" now ", NOW), { ok: true, value: { ms: NOW, read: "now" } });
    assert.equal(parseInstant("next tuesday", NOW).ok, false);
    assert.equal(parseInstant("", NOW).ok, false);
    assert.equal(parseInstant("99999999999999999999999", NOW, "s").ok, false);
  });
});

describe("readings", () => {
  test("relative, in the largest unit", () => {
    assert.equal(relative(NOW - 3 * 86_400_000, NOW), "3 days ago");
    assert.equal(relative(NOW + 2 * 3_600_000, NOW), "in 2 hours");
    assert.equal(relative(NOW, NOW), "now");
  });

  test("zone offset and ISO in a zone, summer time included", () => {
    assert.equal(offset(NOW, "UTC"), "+00:00");
    assert.equal(offset(NOW, "Europe/Paris"), "+01:00");
    assert.equal(isoInZone(NOW + 5, "Europe/Paris"), "2024-03-01T10:00:00.005+01:00");
    assert.equal(
      isoInZone(Date.UTC(2024, 6, 1, 0, 0), "Europe/Paris"),
      "2024-07-01T02:00:00.000+02:00",
    );
    assert.equal(
      isoInZone(Date.UTC(2024, 0, 1, 0, 0), "America/New_York"),
      "2023-12-31T19:00:00.000-05:00",
    );
  });

  test("years before 1000, before our era and after 9999", () => {
    const at = (year: number) => new Date(0).setUTCFullYear(year, 2, 15);
    assert.equal(isoInZone(at(50), "UTC"), "0050-03-15T00:00:00.000+00:00");
    assert.equal(isoInZone(at(0), "UTC"), "0000-03-15T00:00:00.000+00:00");
    assert.equal(isoInZone(at(-43), "UTC"), "-000043-03-15T00:00:00.000+00:00");
    assert.equal(isoInZone(at(12345), "UTC"), "+012345-03-15T00:00:00.000+00:00");
    const local = (year: number) => describeInstant(at(year), NOW, "UTC")[4]?.value ?? "";
    assert.match(local(50), /15 March 50 AD/);
    assert.match(local(-43), /15 March 44 BC/);
    assert.match(local(2024), /15 March 2024 at/);
  });

  test("the table", () => {
    const rows = Object.fromEntries(
      describeInstant(NOW, NOW, "UTC").map((r) => [r.label, r.value]),
    );
    assert.equal(rows["Unix seconds"], "1709283600");
    assert.equal(rows["ISO 8601 UTC"], "2024-03-01T09:00:00.000Z");
    assert.equal(rows["RFC 7231 (HTTP)"], "Fri, 01 Mar 2024 09:00:00 GMT");
    assert.equal(rows.Relative, "now");
  });
});
