import assert from "node:assert/strict";
import { test } from "node:test";
import { fieldText, issueDetailSchema, toIssueDetail } from "./issue";

test("issue: field values as text, dates as days, empty ones dropped", () => {
  assert.equal(fieldText("SingleEnumIssueCustomField", { name: "Bug" }), "Bug");
  assert.equal(
    fieldText("MultiUserIssueCustomField", [{ fullName: "Ada" }, { login: "lin" }]),
    "Ada, lin",
  );
  assert.equal(fieldText("DateIssueCustomField", Date.UTC(2026, 11, 20, 15)), "2026-12-20");
  assert.equal(fieldText("PeriodIssueCustomField", { presentation: "1d 2h" }), "1d 2h");
  assert.equal(fieldText("SimpleIssueCustomField", 3), "3");
  assert.equal(fieldText("X", null), "");
  assert.equal(fieldText("X", []), "");
});

test("issue: the detail, from YouTrack's answer", () => {
  const d = toIssueDetail(
    issueDetailSchema.parse({
      id: "2-1",
      idReadable: "NX-1",
      summary: "Tenir la brèche",
      description: null,
      reporter: { fullName: null, login: "ada" },
      tags: [{ name: "front" }],
      parent: { issues: [{ idReadable: "NX-0", summary: "Story" }] },
      subtasks: { issues: [{ idReadable: "NX-2", summary: "Sub", resolved: 1 }] },
      links: [
        {
          direction: "BOTH",
          linkType: { name: "Subtask" },
          issues: [{ idReadable: "NX-2", summary: "Sub" }],
        },
        {
          direction: "INWARD",
          linkType: {
            name: "Depend",
            sourceToTarget: "is required for",
            targetToSource: "depends on",
          },
          issues: [{ idReadable: "NX-9", summary: "Dep" }],
        },
        { direction: "OUTWARD", linkType: { name: "Relates" }, issues: [] },
      ],
      customFields: [
        { $type: "StateIssueCustomField", name: "State", value: { name: "Open" } },
        { $type: "SingleUserIssueCustomField", name: "Assignee", value: null },
        {
          $type: "SimpleIssueCustomField",
          name: "Merge request URL",
          value: "https://git.example/mr/1",
        },
      ],
      comments: [{ id: "c1", text: "ok", author: { fullName: "Lin" } }],
    }),
  );
  assert.equal(d.description, "");
  assert.equal(d.reporter, "ada");
  assert.deepEqual(d.tags, ["front"]);
  assert.equal(d.parent?.idReadable, "NX-0");
  assert.equal(d.subtasks[0]?.resolved, true);
  assert.deepEqual(d.links, [
    { label: "depends on", issues: [{ idReadable: "NX-9", summary: "Dep", resolved: false }] },
  ]);
  assert.deepEqual(d.fields, [
    { name: "State", value: "Open", url: false },
    { name: "Merge request URL", value: "https://git.example/mr/1", url: true },
  ]);
  assert.equal(d.comments[0]?.author, "Lin");
});
