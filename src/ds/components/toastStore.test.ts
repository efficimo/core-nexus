import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  dismiss,
  remove,
  subscribe,
  TOAST_TICKS,
  toast,
  toastEntries,
  VISIBLE,
} from "./toastStore";

const titles = () => toastEntries().map((e) => `${e.title}${e.leaving ? " (leaving)" : ""}`);
let stops: (() => void)[] = [];
const watch = (listener = () => {}) => stops.push(subscribe(listener));

afterEach(() => {
  for (const stop of stops) stop();
  stops = [];
  for (const e of toastEntries()) remove(e.id);
});

test("a shown toast fades out, then goes", () => {
  watch();
  const id = toast({ title: "a" });
  dismiss(id);
  assert.deepEqual(titles(), ["a (leaving)"]);
  remove(id);
  assert.deepEqual(titles(), []);
});

test("a toast dismissed in line never shows", () => {
  const seen = new Set<string>();
  watch(() => {
    for (const e of toastEntries().slice(0, VISIBLE)) seen.add(e.title);
  });
  const ids = ["a", "b", "c", "queued", "next"].map((title) => toast({ title }));
  dismiss(ids[3] as number);
  assert.deepEqual(titles(), ["a", "b", "c", "next"]);
  dismiss(ids[0] as number);
  remove(ids[0] as number);
  assert.deepEqual([...seen], ["a", "b", "c", "next"]);
});

test("without a region, dismissing leaves nothing behind", () => {
  dismiss(toast({ title: "a" }));
  assert.deepEqual(titles(), []);
});

test("an unknown id changes nothing", () => {
  let calls = 0;
  watch(() => calls++);
  dismiss(-1);
  assert.equal(calls, 0);
});

test("the default life: none for an error, unless asked", () => {
  toast({ title: "a" });
  toast({ title: "b", tone: "error" });
  toast({ title: "c", tone: "danger", duration: 10 });
  assert.deepEqual(
    toastEntries().map((e) => e.duration),
    [TOAST_TICKS, null, 10],
  );
});
