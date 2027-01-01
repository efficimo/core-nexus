import assert from "node:assert/strict";
import { test } from "node:test";
import { placeOf } from "./address";
import type { Member, Squad } from "./types";

const member = (id: string) => ({ id }) as Member;
const SQUADS = [
  { id: "alpha", members: [member("ada"), member("bran")] },
  { id: "beta", members: [member("cyra")] },
] as unknown as Squad[];

test("a member's id opens the sheet, with its squad", () => {
  const place = placeOf("#cyra", SQUADS);
  assert.equal(place.kind, "member");
  assert.equal(place.squad?.id, "beta");
});

test("a squad's id shows the roster, at that squad", () => {
  assert.deepEqual(placeOf("#beta", SQUADS), { kind: "roster", squad: SQUADS[1] });
});

test("no hash, or an unknown one, shows the whole roster", () => {
  for (const hash of ["", "#", "#nobody"]) {
    assert.deepEqual(placeOf(hash, SQUADS), { kind: "roster", squad: undefined });
  }
});
