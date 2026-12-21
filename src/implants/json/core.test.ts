import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { errorPlace, formatJson, jsonStats, parseJson, sortKeys } from "./core";

describe("formatJson", () => {
  test("pretty-prints with 2, 4 spaces or a tab, and minifies", () => {
    const text = '{"a":[1,2],"b":{"c":null}}';
    assert.deepEqual(formatJson(text, "2"), {
      ok: true,
      value: '{\n  "a": [\n    1,\n    2\n  ],\n  "b": {\n    "c": null\n  }\n}',
    });
    const four = formatJson(text, "4");
    assert.equal(four.ok && four.value.split("\n")[1], '    "a": [');
    const tab = formatJson(text, "tab");
    assert.ok(tab.ok && tab.value.includes('\n\t"a"'));
    assert.deepEqual(formatJson('{ "a" : [ 1 , 2 ] }', "min"), { ok: true, value: '{"a":[1,2]}' });
  });

  test("sorts keys at every depth, keeping array order", () => {
    assert.deepEqual(sortKeys({ b: 1, a: [{ d: 1, c: 2 }, 3] }), { a: [{ c: 2, d: 1 }, 3], b: 1 });
    assert.deepEqual(formatJson('{"b":1,"a":2}', "min", { sort: true }), {
      ok: true,
      value: '{"a":2,"b":1}',
    });
  });

  test("an invalid document fails with its place", () => {
    const r = formatJson('{\n  "a": 1,\n  "b" 2\n}', "2");
    assert.equal(r.ok, false);
    assert.match(!r.ok ? r.error : "", /^Line 3, column \d+: /);
    // The engine's own position is not repeated.
    assert.doesNotMatch(!r.ok ? r.error : "", /position|\(line/);
  });
});

describe("parseJson", () => {
  test("empty input is an error, not a crash", () => {
    assert.deepEqual(parseJson("  \n"), { ok: false, error: { message: "Nothing to parse" } });
  });

  test("reads the place from either engine message", () => {
    assert.deepEqual(errorPlace("Unexpected token at line 4 column 2 of the JSON data", ""), {
      line: 4,
      column: 2,
    });
    assert.deepEqual(errorPlace("Unexpected token } in JSON at position 8", '{"a":\n 1,}'), {
      line: 2,
      column: 3,
    });
    assert.deepEqual(errorPlace("JSON Parse error: Unexpected EOF", "{"), {});
  });
});

describe("jsonStats", () => {
  test("kind, keys, depth and UTF-8 bytes", () => {
    const text = '{"é":[{"x":1}],"b":2}';
    assert.deepEqual(jsonStats(JSON.parse(text), text), {
      kind: "object",
      keys: 3,
      depth: 3,
      bytes: 22,
    });
    assert.equal(jsonStats(null, "null").kind, "null");
  });
});
