import assert from "node:assert/strict";
import { test } from "node:test";
import { describeSubscription, subscriptionOf } from "./subscription";

const PEOPLE = ["Ada", "Bran", "Cyra", "Dax"];
const TEAMS = { kernel: ["Ada", "Cyra"], vertex: ["Bran", "Late Comer"], empty: ["Late Comer"] };

test("everyone: no filter", () => {
  const what = subscriptionOf(null, PEOPLE, TEAMS);
  assert.deepEqual(what, {});
  assert.deepEqual(describeSubscription(what ?? {}), {
    summary: "Everyone in the feed, newcomers included.",
    defaultName: "Absences PayFit",
  });
});

test("no one: no link, rather than everyone's", () => {
  assert.equal(subscriptionOf([], PEOPLE, TEAMS), null);
  assert.equal(subscriptionOf([], [], {}), null);
});

test("exactly some teams, as the feed knows them: those teams", () => {
  assert.deepEqual(subscriptionOf(["Cyra", "Ada"], PEOPLE, TEAMS), { teams: ["kernel"] });
  assert.deepEqual(subscriptionOf(["Bran"], PEOPLE, TEAMS), { teams: ["vertex"] });
  const both = subscriptionOf(["Bran", "Cyra", "Ada"], PEOPLE, TEAMS);
  assert.deepEqual(both, { teams: ["kernel", "vertex"] });
  assert.deepEqual(describeSubscription(both ?? {}), {
    summary: "The teams kernel, vertex: the link follows their changes.",
    defaultName: "Absences kernel, vertex",
  });
});

test("a team and someone else, or part of a team: the names", () => {
  const mixed = subscriptionOf(["Dax", "Cyra", "Ada"], PEOPLE, TEAMS);
  assert.deepEqual(mixed, { people: ["Ada", "Cyra", "Dax"] });
  assert.equal(describeSubscription(mixed ?? {}).summary, "The 3 people shown, by name.");
  const one = subscriptionOf(["Ada"], PEOPLE, TEAMS);
  assert.deepEqual(one, { people: ["Ada"] });
  assert.equal(describeSubscription(one ?? {}).summary, "The one person shown, by name.");
});
