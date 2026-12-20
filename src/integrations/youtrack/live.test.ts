import assert from "node:assert/strict";
import { test } from "node:test";
import { eventSourceUrl, eventTypeOf, isBoardEvent } from "./live";

test("live: the stream URL carries the ticket, asks for the event type only", () => {
  const url = new URL(eventSourceUrl("https://yt.example", "t/1+2"));
  assert.equal(url.origin + url.pathname, "https://yt.example/api/eventSourceBus");
  assert.equal(url.searchParams.get("ticket"), "t/1+2");
  assert.equal(url.searchParams.get("fields"), "eventType");
  assert.equal(url.searchParams.get("omitEventNames"), "true");
});

test("live: sprint events reload the board, pings and others do not", () => {
  assert.equal(eventTypeOf('{"eventType": "ping"}'), "ping");
  assert.equal(eventTypeOf("not json"), undefined);
  for (const t of [
    "sprintCellUpdate",
    "sprintSwimlaneUpdate",
    "sprintIssueRemove",
    "sprintIssuesReorder",
  ]) {
    assert.equal(isBoardEvent(t), true, t);
  }
  for (const t of ["ping", "issueMessage", undefined])
    assert.equal(isBoardEvent(t), false, String(t));
});
