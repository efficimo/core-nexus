/**
 * The search thread of Patternist: a costly pattern blocks this worker, which
 * runner.ts can stop, and not the page. Says "ready" once loaded, then
 * answers each job in turn.
 */
import { type Job, search } from "./core";
import type { Reply } from "./runner";

const reply = (r: Reply) => self.postMessage(r);

self.addEventListener("message", (e: MessageEvent<Job>) => reply(search(e.data)));
reply("ready");
