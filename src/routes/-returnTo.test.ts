import assert from "node:assert/strict";
import { test } from "node:test";
import { returnPath } from "./-returnTo";

test("a page of the app comes back with its search", () => {
  assert.equal(returnPath("/directives?board=102-39"), "/directives?board=102-39");
  assert.equal(returnPath("/implants/monolith#a"), "/implants/monolith#a");
});

test("another origin, the sign-in, Hub's return and the home page do not", () => {
  const refused = [
    "//evil.test",
    "/\\evil.test",
    "/\t/evil.test",
    "https://evil.test",
    "/..//evil.test",
  ];
  const pages = [
    "javascript:alert(1)",
    "/login",
    "/login/",
    "/youtrack/callback?code=1",
    "/",
    "",
    3,
  ];
  for (const value of [...refused, ...pages, undefined]) assert.equal(returnPath(value), undefined);
});
