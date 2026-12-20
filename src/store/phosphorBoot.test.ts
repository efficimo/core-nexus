import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { PHOSPHORS } from "../ds/styles/phosphors";
import { PHOSPHOR_KEY, phosphorBootScript } from "./phosphorBoot";

/** Runs the boot script on a fake document, with `stored` in localStorage. */
function boot(stored: string | null) {
  const props: Record<string, string> = {};
  const meta = { content: "#000000", setAttribute: (_: string, v: string) => (meta.content = v) };
  runInNewContext(phosphorBootScript(), {
    localStorage: { getItem: (k: string) => (k === PHOSPHOR_KEY ? stored : null) },
    document: {
      documentElement: { style: { setProperty: (k: string, v: string) => (props[k] = v) } },
      querySelector: () => meta,
    },
  });
  return { props, theme: meta.content };
}

test("each phosphor sets the ink, the paper and the theme colour of PHOSPHORS", () => {
  for (const [name, { ink, paper }] of Object.entries(PHOSPHORS)) {
    assert.deepEqual(boot(name), { props: { "--ink": ink, "--paper": paper }, theme: ink }, name);
  }
});

test("nothing stored, or an unknown value, leaves the CSS defaults", () => {
  assert.deepEqual(boot(null), { props: {}, theme: "#000000" });
  assert.deepEqual(boot("toString"), { props: {}, theme: "#000000" });
  assert.deepEqual(boot("neon"), { props: {}, theme: "#000000" });
});
