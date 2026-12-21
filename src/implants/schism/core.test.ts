import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { diffLines, diffStats, type Op, splitLines, unifiedDiff } from "./core";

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

  test("ignoring case and whitespace keeps the new text", () => {
    assert.equal(
      compact(diff("Foo  bar\n", "  foo bar", { ignoreCase: true, ignoreWhitespace: true })),
      "   foo bar",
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

  test("stats", () => {
    assert.deepEqual(diffStats(diff("a\nb", "a\nc\nd")), { added: 2, removed: 1, unchanged: 1 });
  });
});
