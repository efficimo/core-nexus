import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DataFetchError, pickFromRecord, readBody } from "./records";

describe("data records", () => {
  it("picks an entry by its own id only", () => {
    const record = { ada: { name: "Ada" } };
    assert.deepEqual(pickFromRecord(record, "ada"), { id: "ada", name: "Ada" });
    for (const id of ["constructor", "toString", "__proto__", "bob"]) {
      assert.equal(pickFromRecord(record, id), undefined);
    }
  });

  it("reads a good response, throws the status of any other", async () => {
    assert.equal(await readBody("sigils", new Response("abc")), "abc");
    for (const status of [404, 503]) {
      await assert.rejects(
        readBody("sigils", new Response("<!doctype html>", { status })),
        (e) => e instanceof DataFetchError && e.status === status && e.message.includes("sigils"),
      );
    }
  });
});
