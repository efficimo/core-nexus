import assert from "node:assert/strict";
import { describe, mock, test } from "node:test";
import { createSaver } from "./saver";

describe("createSaver", () => {
  test("writes the last value after the pause, or at once on flush", () => {
    mock.timers.enable({ apis: ["setTimeout"] });
    try {
      const written: number[] = [];
      const saver = createSaver<number>((n) => written.push(n), 300);
      saver.save(1);
      mock.timers.tick(200);
      saver.save(2);
      mock.timers.tick(299);
      assert.deepEqual(written, []);
      mock.timers.tick(1);
      assert.deepEqual(written, [2]);
      saver.save(3);
      saver.flush();
      saver.flush();
      mock.timers.tick(1000);
      assert.deepEqual(written, [2, 3]);
    } finally {
      mock.timers.reset();
    }
  });
});
