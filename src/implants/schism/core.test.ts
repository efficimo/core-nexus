import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  type DiffOptions,
  diffLines,
  diffStats,
  hunks,
  type Op,
  patchOps,
  splitLines,
  unifiedDiff,
} from "./core";

function diff(a: string, b: string, options = {}): Op[] {
  const r = diffLines(splitLines(a), splitLines(b), options);
  if (!r.ok) throw new Error(r.error);
  return r.value;
}

const compact = (ops: Op[]) =>
  ops.map((o) => ({ equal: " ", del: "-", add: "+" })[o.type] + o.text).join("|");

/** Applying the script to `a` gives `b`, and dropping it gives `a` back. */
function check(a: string, b: string) {
  const ops = diff(a, b);
  assert.deepEqual(
    ops.filter((o) => o.type !== "add").map((o) => o.text),
    splitLines(a),
  );
  assert.deepEqual(
    ops.filter((o) => o.type !== "del").map((o) => o.text),
    splitLines(b),
  );
  return ops;
}

describe("diffLines", () => {
  test("the shortest script, deletions before insertions", () => {
    assert.equal(compact(check("a\nb\nc\n", "a\nx\nc\n")), " a|-b|+x| c");
    assert.equal(
      compact(check("a\nb\nc\na\nb\nb\na", "c\nb\na\nb\na\nc")).replace(/[^-+]/g, "").length,
      5,
    );
  });

  test("empty sides, identical texts", () => {
    assert.equal(compact(check("", "a\nb")), "+a|+b");
    assert.equal(compact(check("a\nb", "")), "-a|-b");
    assert.equal(compact(check("a\nb", "a\nb\n")), " a| b");
    assert.deepEqual(diff("", ""), []);
  });

  test("line numbers on each side", () => {
    const ops = diff("a\nb\nc", "b\nc\nd");
    assert.deepEqual(ops, [
      { type: "del", text: "a", a: 1 },
      { type: "equal", text: "b", a: 2, b: 1 },
      { type: "equal", text: "c", a: 3, b: 2 },
      { type: "add", text: "d", b: 3 },
    ]);
  });

  test("ignoring case and whitespace keeps the text of the original", () => {
    assert.equal(
      compact(diff("Foo  bar\n", "  foo bar", { ignoreCase: true, ignoreWhitespace: true })),
      " Foo  bar",
    );
    assert.equal(compact(diff("Foo", "foo")), "-Foo|+foo");
  });

  test("random texts always give a valid script", () => {
    let seed = 7;
    const rand = () => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return seed / 2_147_483_648;
    };
    const text = () =>
      Array.from({ length: Math.floor(rand() * 12) }, () => "abc"[Math.floor(rand() * 3)]).join(
        "\n",
      );
    for (let i = 0; i < 200; i++) check(text(), text());
  });

  test("CRLF and CR line ends", () => {
    assert.deepEqual(splitLines("a\r\nb\rc\n"), ["a", "b", "c"]);
  });
});

describe("unified diff", () => {
  test("hunks with context, as diff -u", () => {
    const a = "1\n2\n3\n4\n5\n6\n7\n8\n9\n10\n11\n12\n";
    const b = "1\n2\n3\n4\nfive\n6\n7\n8\n9\n10\n11\n12\n13\n";
    assert.equal(
      unifiedDiff(diff(a, b), "old.txt", "new.txt"),
      [
        "--- old.txt",
        "+++ new.txt",
        "@@ -2,7 +2,7 @@",
        " 2",
        " 3",
        " 4",
        "-5",
        "+five",
        " 6",
        " 7",
        " 8",
        "@@ -10,3 +10,4 @@",
        " 10",
        " 11",
        " 12",
        "+13",
        "",
      ].join("\n"),
    );
    assert.equal(unifiedDiff(diff("a", "a")), "");
    assert.match(unifiedDiff(diff("", "x")), /@@ -0,0 \+1,1 @@/);
  });

  const patch = (a: string, b: string, options: DiffOptions = {}) =>
    unifiedDiff(patchOps(diff(a, b, options), a, b, options))
      .split("\n")
      .slice(3, -1);
  const NO_EOL = "\\ No newline at end of file";

  test("the context is the original's, whatever the options ignore", () => {
    assert.deepEqual(patch("Foo\nx\n", "foo\ny\n", { ignoreCase: true }), [" Foo", "-x", "+y"]);
  });

  test("a missing final newline is a change of the last line", () => {
    assert.deepEqual(patch("a\nb", "a\nb\n"), [" a", "-b", NO_EOL, "+b"]);
    assert.deepEqual(patch("a\nb\n", "a\nb"), [" a", "-b", "+b", NO_EOL]);
    // The last line of one side, in the middle of the other.
    assert.deepEqual(patch("a", "a\nb\n"), ["-a", NO_EOL, "+a", "+b"]);
    assert.deepEqual(patch("a\nb\n", "a"), ["-a", "-b", "+a", NO_EOL]);
  });

  test("missing on both sides, it is told once on an unchanged line", () => {
    assert.deepEqual(patch("a\nz", "b\nz"), ["-a", "+b", " z", NO_EOL]);
    assert.deepEqual(patch("a", "b"), ["-a", NO_EOL, "+b", NO_EOL]);
    assert.deepEqual(patch("a", "a"), []);
  });

  test("ignored with the whitespace", () => {
    assert.deepEqual(patch("a", "a\n", { ignoreWhitespace: true }), []);
    assert.deepEqual(patch("x\na", "y\na\n", { ignoreWhitespace: true }), [
      "-x",
      "+y",
      " a",
      NO_EOL,
    ]);
  });

  test("many hunks: the counts of the last one, in linear time", () => {
    const n = 200_000;
    const ops: Op[] = Array.from({ length: n }, (_, i) =>
      i % 10 === 5
        ? { type: "add", text: "+", b: i + 1 }
        : { type: "equal", text: "=", a: i + 1, b: i + 1 },
    );
    const hs = hunks(ops);
    assert.equal(hs.length, n / 10);
    assert.equal(hs.at(-1)?.header, "@@ -179994,6 +199993,7 @@");
  });

  test("stats", () => {
    assert.deepEqual(diffStats(diff("a\nb", "a\nc\nd")), { added: 2, removed: 1, unchanged: 1 });
  });
});
