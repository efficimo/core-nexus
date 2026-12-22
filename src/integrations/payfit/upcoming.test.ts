import assert from "node:assert/strict";
import { test } from "node:test";
import type { Absence } from "./ics";
import { awayAround } from "./upcoming";

let uid = 0;
const away = (
  person: string,
  start: string,
  end = start,
  halves: Partial<Absence> = {},
): Absence => ({
  uid: String(uid++),
  person,
  start,
  end,
  ...halves,
});

// 2026-12-22 is a Tuesday.
const TODAY = "2026-12-22";
const around = (absences: Absence[], shown: string[] | null = null) =>
  awayAround(absences, shown && new Set(shown), TODAY);

test("today, and the seven days that follow", () => {
  const { now, next } = around([
    away("Ada", "2026-12-21", "2026-12-23"),
    away("Bran", "2026-12-29"),
    away("Cyra", "2026-12-30"),
    away("Dax", "2026-12-21"),
  ]);
  assert.deepEqual(
    now.map((s) => [s.person, s.end]),
    [["Ada", "2026-12-23"]],
  );
  assert.deepEqual(
    next.map((s) => s.person),
    ["Bran"],
  );
});

test("absences that follow each other are one, over a weekend too", () => {
  const { now, next } = around([
    away("Ada", "2026-12-22", "2026-12-25"),
    away("Ada", "2026-12-28", "2026-12-31"),
  ]);
  assert.equal(now[0]?.end, "2026-12-31");
  assert.deepEqual(next, []);
});

test("a day at work in between: two absences", () => {
  const { now, next } = around([away("Ada", "2026-12-22"), away("Ada", "2026-12-24")]);
  assert.equal(now[0]?.end, TODAY);
  assert.equal(next[0]?.start, "2026-12-24");
});

test("half days: today's, and a single day's", () => {
  const { now, next } = around([
    away("Ada", TODAY, TODAY, { startHalf: "pm", endHalf: "pm" }),
    away("Bran", "2026-12-23", "2026-12-23", { startHalf: "am", endHalf: "am" }),
  ]);
  assert.equal(now[0]?.half, "pm");
  assert.equal(next[0]?.half, "am");
});

test("only the people shown", () => {
  const { now } = around([away("Ada", TODAY), away("Bran", TODAY)], ["Bran"]);
  assert.deepEqual(
    now.map((s) => s.person),
    ["Bran"],
  );
});
