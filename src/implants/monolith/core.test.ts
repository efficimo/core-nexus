import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { errorPlace, formatJson, jsonStats, parseJson } from "./core";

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
    assert.deepEqual(formatJson('{"b":1,"a":[{"d":1,"c":2},3]}', "min", { sort: true }), {
      ok: true,
      value: '{"a":[{"c":2,"d":1},3],"b":1}',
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

describe("what JSON.parse would lose", () => {
  const min = (text: string, sort = false) => {
    const r = formatJson(text, "min", { sort });
    if (!r.ok) throw new Error(r.error);
    return r.value;
  };

  test("numbers keep the digits they are written with", () => {
    const text = '{"id":12345678901234567890,"price":1.0,"big":1e400,"z":-0,"e":1E+2}';
    assert.equal(min(text), text);
  });

  test("keys keep their order, even the ones that read as numbers", () => {
    assert.equal(min('{"b":1,"2":2,"1":3,"__proto__":4}'), '{"b":1,"2":2,"1":3,"__proto__":4}');
  });

  test("a repeated key is kept and reported, once, in its own object only", () => {
    const text = '{"a":1,"b":{"a":2},"a":3,"\\u0061":4}';
    const parsed = parseJson(text);
    assert.ok(parsed.ok);
    assert.deepEqual(parsed.doc.duplicates, ["a"]);
    assert.equal(min(text), '{"a":1,"b":{"a":2},"a":3,"a":4}');
    assert.equal(min('{"b":0,"a":1,"a":2}', true), '{"a":1,"a":2,"b":0}');
  });

  test("strings: quotes, escapes and structure characters inside", () => {
    const value = { 'k"]\\': "a, b: [{\n}] \\", é: "\u2028😀", "": "" };
    const text = JSON.stringify(value);
    assert.equal(min(text), text);
    assert.equal(min('["\\u00e9\\/"]'), '["é/"]');
  });

  test("the same text as JSON.stringify on ordinary documents", () => {
    const value = { a: [], b: {}, c: [1, [true, null], { d: "x" }], e: -1.5 };
    for (const [indent, space] of [
      ["2", 2],
      ["tab", "\t"],
      ["min", 0],
    ] as const) {
      const r = formatJson(` ${JSON.stringify(value, null, 3)}\n`, indent);
      assert.deepEqual(r, { ok: true, value: JSON.stringify(value, null, space) });
    }
  });
});

describe("large documents", () => {
  test("a long array", () => {
    const text = JSON.stringify(Array.from({ length: 300_000 }, (_, i) => i));
    const parsed = parseJson(text);
    assert.ok(parsed.ok);
    assert.equal(jsonStats(parsed.doc, text).depth, 1);
    assert.deepEqual(formatJson(text, "min"), { ok: true, value: text });
  });

  test("a deep nesting is minified; its indentation is refused, not thrown", () => {
    const text = "[".repeat(100_000) + "]".repeat(100_000);
    const parsed = parseJson(text);
    assert.ok(parsed.ok);
    assert.equal(parsed.doc.depth, 100_000);
    assert.deepEqual(formatJson(text, "min", { sort: true }), { ok: true, value: text });
    const r = formatJson(text, "2");
    assert.match(!r.ok ? r.error : "", /Minify/);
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
    const parsed = parseJson(text);
    assert.ok(parsed.ok);
    assert.deepEqual(jsonStats(parsed.doc, text), {
      kind: "object",
      keys: 3,
      depth: 3,
      bytes: 22,
    });
    const scalar = parseJson("null");
    assert.ok(scalar.ok);
    assert.deepEqual(jsonStats(scalar.doc, "null"), { kind: "null", keys: 0, depth: 0, bytes: 4 });
  });
});
