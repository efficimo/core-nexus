import assert from "node:assert/strict";
import { test } from "node:test";
import {
  exportConfig,
  hubUrlOf,
  instanceUrlSchema,
  parseConfigForm,
  parseConfigJson,
  redirectUri,
} from "./config";

const url = (raw: string) => instanceUrlSchema.safeParse(raw);

test("instance URL: https kept, trailing slashes and spaces removed, a path kept", () => {
  assert.equal(url(" https://youtrack.example.test/ ").data, "https://youtrack.example.test");
  assert.equal(
    url("https://example.myjetbrains.com/youtrack//").data,
    "https://example.myjetbrains.com/youtrack",
  );
  assert.equal(url("HTTPS://YouTrack.Example.test").data, "https://youtrack.example.test");
});

test("instance URL: http only on localhost", () => {
  assert.equal(url("http://localhost:8080/").data, "http://localhost:8080");
  assert.equal(url("http://127.0.0.1:8080").data, "http://127.0.0.1:8080");
  assert.equal(url("http://youtrack.example.test").success, false);
  assert.equal(url("ftp://youtrack.example.test").success, false);
});

test("instance URL: refused when not a URL, empty, with a query, a fragment or credentials", () => {
  for (const raw of [
    "",
    "youtrack.example.test",
    "https://x.test/?a=1",
    "https://x.test/#h",
    "https://u:p@x.test",
  ]) {
    assert.equal(url(raw).success, false, raw);
  }
});

test("Hub: given, else {youtrackUrl}/hub", () => {
  assert.equal(hubUrlOf({ youtrackUrl: "https://y.test", clientId: "c" }), "https://y.test/hub");
  assert.equal(
    hubUrlOf({ youtrackUrl: "https://y.test", clientId: "c", hubUrl: "https://hub.test" }),
    "https://hub.test",
  );
});

test("JSON: a valid configuration, normalised", () => {
  const r = parseConfigJson(
    '{"version":1,"youtrackUrl":"https://y.test/","clientId":" core-nexus "}',
  );
  assert.deepEqual(r, {
    ok: true,
    config: { youtrackUrl: "https://y.test", clientId: "core-nexus" },
  });
  const h = parseConfigJson(
    '{"version":1,"youtrackUrl":"https://y.test","clientId":"c","hubUrl":"https://hub.test/"}',
  );
  assert.deepEqual(h, {
    ok: true,
    config: { youtrackUrl: "https://y.test", clientId: "c", hubUrl: "https://hub.test" },
  });
});

test("JSON: an unknown field is refused, a secret with an explicit message", () => {
  const r = parseConfigJson(
    '{"version":1,"youtrackUrl":"https://y.test","clientId":"c","clientSecret":"s","color":"red"}',
  );
  assert.equal(r.ok, false);
  if (r.ok) return;
  const byPath = Object.fromEntries(r.issues.map((i) => [i.path, i.message]));
  assert.match(byPath.clientSecret ?? "", /secret has no place/);
  assert.match(byPath.color ?? "", /Unknown field/);
});

test("JSON: a missing or unknown version is refused", () => {
  for (const text of [
    '{"youtrackUrl":"https://y.test","clientId":"c"}',
    '{"version":2,"youtrackUrl":"https://y.test","clientId":"c"}',
  ]) {
    const r = parseConfigJson(text);
    assert.equal(r.ok, false, text);
    if (!r.ok)
      assert.ok(
        r.issues.some((i) => i.path === "version"),
        text,
      );
  }
});

test("JSON: errors by field, with Zod's path; not JSON, not an object", () => {
  const r = parseConfigJson('{"version":1,"youtrackUrl":"http://y.test","clientId":""}');
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(r.issues.map((i) => i.path).sort(), ["clientId", "youtrackUrl"]);
  assert.equal(parseConfigJson("{nope").ok, false);
  assert.equal(parseConfigJson("[1]").ok, false);
});

test("the form and the JSON give the same configuration; export round-trips", () => {
  const form = parseConfigForm({
    youtrackUrl: " https://y.test/youtrack/ ",
    clientId: "core-nexus",
  });
  const json = parseConfigJson(
    '{"version":1,"youtrackUrl":"https://y.test/youtrack","clientId":"core-nexus"}',
  );
  assert.deepEqual(form, json);
  assert.ok(form.ok);
  if (form.ok) assert.deepEqual(parseConfigJson(exportConfig(form.config)), form);
});

test("the callback under Vite's base path", () => {
  assert.equal(
    redirectUri("https://efficimo.github.io", "/core-nexus/"),
    "https://efficimo.github.io/core-nexus/youtrack/callback",
  );
  assert.equal(
    redirectUri("http://localhost:5173", "/"),
    "http://localhost:5173/youtrack/callback",
  );
});
