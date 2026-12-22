import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { checkBuildVersion, reloadForMissingChunk } from "./boot";

const BUILD_ID = "#core-nexus/build-id";
const DATA_KEY = "#core-nexus/data-key";

function memory(entries: Record<string, string> = {}) {
  const map = new Map(Object.entries(entries));
  return {
    get length() {
      return map.size;
    },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    dump: () => Object.fromEntries(map),
  };
}

const PRECACHE = "workbox-precache-v2-https://efficimo.github.io/core-nexus/";

/** A browser: storages, caches by name, a server that answers or not. */
function browser() {
  const b = {
    local: memory(),
    session: memory(),
    cacheNames: new Set(["nexus-data", PRECACHE, "other-site"]),
    databases: [] as string[],
    online: true,
    reloads: 0,
  };
  const globals = {
    __BUILD_ID__: "2",
    localStorage: b.local,
    sessionStorage: b.session,
    caches: {
      has: async (n: string) => b.cacheNames.has(n),
      delete: async (n: string) => b.cacheNames.delete(n),
    },
    indexedDB: { deleteDatabase: (n: string) => void b.databases.push(n) },
    fetch: async (url: string, init: RequestInit) => {
      assert.equal(url, "/core-nexus/data/users.json");
      assert.equal(init.method, "HEAD");
      if (!b.online) throw new TypeError("Failed to fetch");
      return new Response(null);
    },
    window: { location: { reload: () => void b.reloads++ } },
  };
  for (const [name, value] of Object.entries(globals)) define(name, value);
  return b;
}

const originals = new Map<string, PropertyDescriptor | undefined>();
function define(name: string, value: unknown) {
  if (!originals.has(name)) {
    originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  }
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}

let b: ReturnType<typeof browser>;
beforeEach(() => {
  mock.method(console, "error", () => {});
  mock.method(console, "warn", () => {});
  b = browser();
});
afterEach(() => {
  mock.restoreAll();
  for (const [name, d] of originals) {
    if (d) Object.defineProperty(globalThis, name, d);
    else Reflect.deleteProperty(globalThis, name);
  }
  originals.clear();
});

const boot = () => checkBuildVersion("/core-nexus/");

describe("checkBuildVersion", () => {
  it("does nothing on the same build", async () => {
    b.local.setItem(BUILD_ID, "2");
    b.local.setItem(DATA_KEY, "k");
    await boot();
    assert.equal(b.local.getItem(DATA_KEY), "k");
    assert.ok(b.cacheNames.has("nexus-data"));
  });

  it("signs out and purges the data on a new build, and only the app's", async () => {
    b.local.setItem(BUILD_ID, "1");
    b.local.setItem(DATA_KEY, "k");
    b.local.setItem("#core-nexus/phosphor", "amber");
    b.local.setItem("other-site", "x");
    b.session.setItem("#core-nexus/youtrack/pending", "{}");
    b.session.setItem("other-site", "y");
    await boot();
    const { "#core-nexus/storage-versions": _, ...local } = b.local.dump();
    assert.deepEqual(local, {
      [BUILD_ID]: "2",
      "#core-nexus/phosphor": "amber",
      "other-site": "x",
    });
    assert.deepEqual(b.session.dump(), { "other-site": "y" });
    assert.deepEqual([...b.cacheNames], [PRECACHE, "other-site"]);
    assert.deepEqual(b.databases, [
      "core-nexus-session-data",
      "core-nexus-session",
      "core-nexus-session-payfit",
    ]);
    assert.equal(b.reloads, 0);
  });

  it("offline, signs out but keeps the data until the server answers", async () => {
    b.local.setItem(BUILD_ID, "1");
    b.local.setItem(DATA_KEY, "k");
    b.online = false;
    await boot();
    assert.equal(b.local.getItem(DATA_KEY), null);
    assert.ok(b.cacheNames.has("nexus-data"));

    // Signed in again from the cached data: kept while still offline.
    b.local.setItem(DATA_KEY, "k");
    await boot();
    assert.equal(b.local.getItem(DATA_KEY), "k");

    b.online = true;
    await boot();
    assert.equal(b.local.getItem(DATA_KEY), null);
    assert.equal(b.cacheNames.has("nexus-data"), false);
    assert.equal(b.local.getItem(BUILD_ID), "2");
  });

  it("never rejects, whatever the browser refuses", async () => {
    const refuse = () => {
      throw new DOMException("denied", "SecurityError");
    };
    define("caches", { has: refuse });
    define("indexedDB", { deleteDatabase: refuse });
    b.local.setItem(DATA_KEY, "k");
    await boot();
    assert.equal(b.local.getItem(DATA_KEY), null);
    assert.equal(b.local.getItem(BUILD_ID), "2");

    define("localStorage", { getItem: refuse });
    await boot();
  });
});

describe("reloadForMissingChunk", () => {
  it("reloads once per build", () => {
    reloadForMissingChunk();
    reloadForMissingChunk();
    assert.equal(b.reloads, 1);
    define("__BUILD_ID__", "3");
    reloadForMissingChunk();
    assert.equal(b.reloads, 2);
  });

  it("does not reload when it cannot remember it", () => {
    define("sessionStorage", undefined);
    reloadForMissingChunk();
    assert.equal(b.reloads, 0);
  });
});
