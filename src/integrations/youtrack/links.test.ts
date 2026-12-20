import assert from "node:assert/strict";
import { test } from "node:test";
import { linkLabel } from "./links";

test("links: a merge request as its number, another URL as its host", () => {
  assert.equal(linkLabel("https://gitlab.example/group/app/-/merge_requests/1234"), "!1234");
  assert.equal(linkLabel("https://gitlab.example/group/app/-/merge_requests/12/diffs"), "!12");
  assert.equal(linkLabel("https://github.com/owner/repo/pull/7"), "#7");
  assert.equal(linkLabel("https://app.slack.com/client/T1/C2"), "app.slack.com");
  assert.equal(linkLabel("Critical"), undefined);
  assert.equal(linkLabel("javascript:alert(1)"), undefined);
});
