import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { PHOSPHORS } from "../ds/styles/phosphors";
import { PHOSPHOR_KEY, phosphorBootScript, phosphorHref } from "./phosphorBoot";

/** Runs the boot script on a fake document, with `stored` in localStorage. */
function boot(stored: string | null) {
  const props: Record<string, string> = {};
  const meta = { content: "#000000", setAttribute: (_: string, v: string) => (meta.content = v) };
  const link = (href: string) => {
    const l = {
      href,
      getAttribute: () => l.href,
      setAttribute: (_: string, v: string) => (l.href = v),
    };
    return l;
  };
  const links = [
    link("/core-nexus/favicon.ico"),
    link("/core-nexus/icon.svg"),
    link("/core-nexus/manifest.webmanifest"),
  ];
  runInNewContext(phosphorBootScript(), {
    localStorage: { getItem: (k: string) => (k === PHOSPHOR_KEY ? stored : null) },
    document: {
      documentElement: { style: { setProperty: (k: string, v: string) => (props[k] = v) } },
      querySelector: () => meta,
      querySelectorAll: () => links,
    },
  });
  return { props, theme: meta.content, links: links.map((l) => l.href) };
}

test("each phosphor sets the ink, the paper and the theme colour of PHOSPHORS", () => {
  for (const [name, { ink, paper }] of Object.entries(PHOSPHORS)) {
    const b = boot(name);
    assert.deepEqual(
      { props: b.props, theme: b.theme },
      { props: { "--ink": ink, "--paper": paper }, theme: ink },
      name,
    );
    const dir = name === "white" ? "" : `icons/${name}/`;
    const manifest = name === "white" ? "manifest" : `manifest-${name}`;
    assert.deepEqual(
      b.links,
      [
        `/core-nexus/${dir}favicon.ico`,
        `/core-nexus/${dir}icon.svg`,
        `/core-nexus/${manifest}.webmanifest`,
      ],
      name,
    );
  }
});

test("nothing stored, or an unknown value, leaves the CSS defaults", () => {
  for (const stored of [null, "toString", "neon"]) {
    const b = boot(stored);
    assert.deepEqual(b.props, {});
    assert.equal(b.theme, "#000000");
    assert.equal(b.links[0], "/core-nexus/favicon.ico");
  }
});

test("phosphorHref: back and forth between the sets, other hrefs untouched", () => {
  assert.equal(phosphorHref("/favicon.ico", "green"), "/icons/green/favicon.ico");
  assert.equal(phosphorHref("/icons/green/favicon.ico", "amber"), "/icons/amber/favicon.ico");
  assert.equal(
    phosphorHref("/icons/paper/apple-touch-icon-180x180.png", "white"),
    "/apple-touch-icon-180x180.png",
  );
  assert.equal(phosphorHref("manifest.webmanifest", "paper"), "manifest-paper.webmanifest");
  assert.equal(phosphorHref("/b/manifest-paper.webmanifest", "white"), "/b/manifest.webmanifest");
  assert.equal(phosphorHref("/other.png", "green"), "/other.png");
});
