import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { compile, findMatches, replaceAll, search, segments } from "./core";

function re(pattern: string, flags = ""): RegExp {
  const r = compile(pattern, flags);
  if (!r.ok) throw new Error(r.error);
  return r.value;
}

describe("compile", () => {
  test("always global, flags deduplicated, a pasted literal is unwrapped", () => {
    assert.equal(re("a+").flags, "g");
    assert.equal(re("a+", "ii").flags, "gi");
    const lit = re("/ab+c/im", "i");
    assert.equal(lit.source, "ab+c");
    assert.equal(lit.flags, "gim");
  });

  test("a path is not a literal: what ends one is flags, each once", () => {
    for (const path of ["/api/v1/users", "/a/gg", "/var/log"]) {
      assert.equal(re(path).source, path.replaceAll("/", "\\/"));
      assert.equal(re(path).flags, "g");
    }
    assert.equal(re("/a\\/b/").source, "a\\/b");
  });

  test("errors without the engine prefix", () => {
    const r = compile("a(", "");
    assert.equal(r.ok, false);
    assert.doesNotMatch(!r.ok ? r.error : "", /^Invalid regular expression/);
    assert.deepEqual(compile("", "g"), { ok: false, error: "Type a pattern" });
    assert.equal(compile("a", "uv").ok, false);
  });
});

describe("findMatches", () => {
  test("indices, numbered and named groups", () => {
    const { matches } = findMatches(re("(?<key>\\w+)=(\\d+)?"), "a=1 b= c=33");
    assert.deepEqual(
      matches.map((m) => [m.index, m.text, m.groups, m.named.key]),
      [
        [0, "a=1", ["a", "1"], "a"],
        [4, "b=", ["b", undefined], "b"],
        [7, "c=33", ["c", "33"], "c"],
      ],
    );
  });

  test("empty matches do not loop; the list is capped", () => {
    assert.equal(findMatches(re("x*"), "abc").matches.length, 4);
    const capped = findMatches(re("."), "abcdef", 4);
    assert.equal(capped.matches.length, 4);
    assert.equal(capped.truncated, true);
    assert.equal(findMatches(re("."), "abcd", 4).truncated, false);
  });

  test("the u flag counts code points", () => {
    assert.deepEqual(
      findMatches(re(".", "u"), "😀a").matches.map((m) => m.text),
      ["😀", "a"],
    );
  });
});

describe("search", () => {
  test("matches, and the replaced text when asked", () => {
    const job = { source: "\\d", flags: "g", text: "a1b2" };
    const found = search(job);
    assert.ok(found.ok);
    assert.equal(found.value.matches.length, 2);
    assert.equal("replaced" in found.value, false);
    const replaced = search({ ...job, replacement: "" });
    assert.ok(replaced.ok);
    assert.equal(replaced.value.replaced, "ab");
  });

  test("what the engine throws is an error", () => {
    assert.equal(search({ source: "(", flags: "", text: "" }).ok, false);
  });
});

describe("segments and replace", () => {
  test("cuts the text around non-empty matches", () => {
    const text = "one two three";
    const { matches } = findMatches(re("t\\w+"), text);
    assert.deepEqual(segments(text, matches), [
      { text: "one " },
      { text: "two", match: 0 },
      { text: " " },
      { text: "three", match: 1 },
    ]);
    const empty = findMatches(re("^"), "ab").matches;
    assert.deepEqual(segments("ab", empty), [{ text: "ab" }]);
  });

  test("replacement patterns", () => {
    assert.equal(
      replaceAll(re("(?<k>\\w+)=(\\w+)"), "a=1 b=2", "$2:$<k> [$&] $$"),
      "1:a [a=1] $ 2:b [b=2] $",
    );
  });
});
