import assert from "node:assert/strict";
import { describe, mock, test } from "node:test";
import type { Result } from "../code-kit/result";
import { type Found, type Job, search } from "./core";
import { createRunner, type Reply, type SearchWorker } from "./runner";

const job = (source: string): Job => ({ source, flags: "g", text: "aab" });

/** A worker driven by hand: it loads and answers when told to. */
class FakeWorker implements SearchWorker {
  onmessage: SearchWorker["onmessage"] = null;
  onerror: SearchWorker["onerror"] = null;
  jobs: Job[] = [];
  ended = false;
  postMessage(j: Job) {
    this.jobs.push(j);
  }
  terminate() {
    this.ended = true;
  }
  say(data: Reply) {
    this.onmessage?.call(this as unknown as Worker, { data } as MessageEvent<Reply>);
  }
  answer() {
    this.say(search(this.jobs.at(-1)!));
  }
}

function setup() {
  const workers: FakeWorker[] = [];
  const got: string[] = [];
  const runner = createRunner(() => {
    const w = new FakeWorker();
    workers.push(w);
    return w;
  }, 1000);
  const run = (source: string) =>
    runner.run(job(source), (r: Result<Found>) =>
      got.push(`${source}: ${r.ok ? r.value.matches.length : r.error}`),
    );
  return { workers, got, runner, run };
}

describe("createRunner", () => {
  test("one worker for the searches that end; the last one asked while it loads", () => {
    const { workers, got, run } = setup();
    run("a");
    run("b");
    assert.deepEqual(workers[0]!.jobs, []);
    workers[0]!.say("ready");
    workers[0]!.answer();
    run("a");
    workers[0]!.answer();
    assert.deepEqual(got, ["b: 1", "a: 2"]);
    assert.equal(workers.length, 1);
  });

  test("a search too long is stopped and said so, and the next one runs", () => {
    mock.timers.enable({ apis: ["setTimeout"] });
    try {
      const { workers, got, run } = setup();
      run("slow");
      // The download does not count.
      mock.timers.tick(5000);
      assert.deepEqual(got, []);
      workers[0]!.say("ready");
      mock.timers.tick(1000);
      assert.equal(workers[0]!.ended, true);
      assert.deepEqual(got, ["slow: Stopped after 1 s: this pattern is too costly on this text"]);
      run("a");
      workers[1]!.say("ready");
      workers[1]!.answer();
      mock.timers.tick(5000);
      assert.equal(got.at(-1), "a: 2");
      assert.equal(got.length, 2);
    } finally {
      mock.timers.reset();
    }
  });

  test("a new search does not wait for the running one, whose answer is dropped", () => {
    const { workers, got, run, runner } = setup();
    run("slow");
    workers[0]!.say("ready");
    run("a");
    assert.equal(workers[0]!.ended, true);
    workers[0]!.answer();
    assert.deepEqual(got, []);
    workers[1]!.say("ready");
    workers[1]!.answer();
    assert.deepEqual(got, ["a: 2"]);
    run("b");
    runner.stop();
    workers[1]!.answer();
    assert.deepEqual(got, ["a: 2"]);
  });

  test("a worker that cannot load is reported", () => {
    const { workers, got, run } = setup();
    run("a");
    workers[0]!.onerror?.call(workers[0] as unknown as Worker, {} as ErrorEvent);
    assert.deepEqual(got, ["a: The search could not run in the background"]);
    run("a");
    assert.equal(workers.length, 2);
  });
});
