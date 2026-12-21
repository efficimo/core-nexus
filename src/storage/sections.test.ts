import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";
import {
  matches,
  pruneStorage,
  SECTIONS,
  type Section,
  type SectionStorage,
  VERSIONS_KEY,
} from "./sections";

function memory(
  entries: Record<string, string>,
): SectionStorage & { dump(): Record<string, string> } {
  const map = new Map(Object.entries(entries));
  return {
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
    dump: () => Object.fromEntries(map),
  };
}

const SEALED = "q83vEjRWeJCrze8SNFZ4kKvN7xI0VniQq83vEjRWeJA=";
const youtrack = SECTIONS.find((s) => s.prefix === "#core-nexus/youtrack/")!;

describe("sections", () => {
  it("keeps valid sections, erases the session", () => {
    const s = memory({
      "#core-nexus/phosphor": "amber",
      "#core-nexus/data-key": "secret",
      "#core-nexus/user-email": "a@b.c",
      "#core-nexus/user-kid": "kid-1",
      "#core-nexus/youtrack/kid-1/key": SEALED,
      "#core-nexus/youtrack/kid-1/connection": SEALED,
      "#core-nexus/youtrack/board": "102-39",
      "#core-nexus/youtrack/card-fields/102-39": '["Type","Assignee"]',
      "#core-nexus/payfit/kid-1/key": SEALED,
      "#core-nexus/payfit/kid-1/connection": SEALED,
      "#core-nexus/cycles/shown": '["Ada"]',
    });
    assert.deepEqual(pruneStorage(s), { migrated: [], erased: [] });
    const { [VERSIONS_KEY]: versions, ...kept } = s.dump();
    assert.equal(JSON.parse(versions ?? "{}")["#core-nexus/payfit/"], 1);
    assert.deepEqual(Object.keys(kept).sort(), [
      "#core-nexus/cycles/shown",
      "#core-nexus/payfit/kid-1/connection",
      "#core-nexus/payfit/kid-1/key",
      "#core-nexus/phosphor",
      "#core-nexus/youtrack/board",
      "#core-nexus/youtrack/card-fields/102-39",
      "#core-nexus/youtrack/kid-1/connection",
      "#core-nexus/youtrack/kid-1/key",
    ]);
  });

  it("erases a whole section when one value no longer matches", () => {
    const s = memory({
      "#core-nexus/youtrack/kid-1/key": SEALED,
      "#core-nexus/youtrack/card-fields/102-39": '{"fields":["Type"]}',
      "#core-nexus/payfit/kid-1/key": SEALED,
    });
    assert.deepEqual(pruneStorage(s).erased, ["#core-nexus/youtrack/"]);
    assert.deepEqual(Object.keys(s.dump()).sort(), ["#core-nexus/payfit/kid-1/key", VERSIONS_KEY]);
  });

  it("erases a section holding an unknown key", () => {
    const s = memory({ "#core-nexus/payfit/kid-1/token": SEALED });
    assert.deepEqual(pruneStorage(s).erased, ["#core-nexus/payfit/"]);
    assert.deepEqual(Object.keys(s.dump()), [VERSIONS_KEY]);
  });

  // A section whose shown list became { people } in version 2.
  const names = z.string().transform((v) => JSON.parse(v) as unknown);
  const v2: Section = {
    prefix: "#core-nexus/cycles/",
    version: 2,
    rules: [[/^shown$/, names.pipe(z.object({ people: z.array(z.string()) }))]],
    migrations: {
      1: {
        rules: [[/^shown$/, names.pipe(z.array(z.string()))]],
        up: (e) => ({ shown: JSON.stringify({ people: JSON.parse(e.shown ?? "[]") }) }),
      },
    },
  };

  it("migrates an older version instead of erasing it", () => {
    const s = memory({ "#core-nexus/cycles/shown": '["Ada"]' });
    assert.deepEqual(pruneStorage(s, [v2]), { migrated: ["#core-nexus/cycles/"], erased: [] });
    assert.equal(s.dump()["#core-nexus/cycles/shown"], '{"people":["Ada"]}');
    assert.equal(s.dump()[VERSIONS_KEY], '{"#core-nexus/cycles/":2}');
    // Once recorded as version 2, it is kept as it is.
    assert.deepEqual(pruneStorage(s, [v2]), { migrated: [], erased: [] });
    assert.equal(s.dump()["#core-nexus/cycles/shown"], '{"people":["Ada"]}');
  });

  it("erases what no migration reads, and a newer version", () => {
    const old = memory({ "#core-nexus/cycles/shown": '"Ada"' });
    assert.deepEqual(pruneStorage(old, [v2]).erased, ["#core-nexus/cycles/"]);
    const newer = memory({
      "#core-nexus/cycles/shown": '["Ada"]',
      [VERSIONS_KEY]: '{"#core-nexus/cycles/":3}',
    });
    assert.deepEqual(pruneStorage(newer, [v2]).erased, ["#core-nexus/cycles/"]);
  });

  it("checks each kind of value", () => {
    const check = (k: string, v: string) =>
      matches({ [k.slice(youtrack.prefix.length)]: v }, youtrack.rules);
    assert.equal(check("#core-nexus/youtrack/kid-1/key", "not base64!"), false);
    assert.equal(check("#core-nexus/youtrack/board", "../x"), false);
    assert.equal(check("#core-nexus/youtrack/dialog-fields/1", "nope"), false);
    assert.equal(check("#core-nexus/youtrack/dialog-fields/1", '["A"]'), true);
    assert.equal(matches({ "": "plaid" }, SECTIONS[0]?.rules ?? []), false);
    assert.equal(matches({ "": "amber" }, SECTIONS[0]?.rules ?? []), true);
  });
});
