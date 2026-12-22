import assert from "node:assert/strict";
import { test } from "node:test";
import {
  awayByDay,
  blockDays,
  blockOf,
  blocksBetween,
  initials,
  monthRange,
  monthsBetween,
  monthWeeks,
} from "./calendar";
import { subscriptionUrl } from "./client";
import { exportWorkerConfig, parseWorkerConfig, parseWorkerConfigJson } from "./config";
import { addDays, parseAbsences } from "./ics";
import { readShown, writeShown } from "./shown";

const ics = (...events: string[]) =>
  ["BEGIN:VCALENDAR", "VERSION:2.0", ...events, "END:VCALENDAR", ""].join("\r\n");
const event = (...lines: string[]) => ["BEGIN:VEVENT", ...lines, "END:VEVENT"].join("\r\n");

test("all-day absences: DTEND is exclusive, the prefix goes", () => {
  const [a] = parseAbsences(
    ics(
      event(
        "UID:1",
        "SUMMARY:Absence - Nicolas Couet",
        "DTSTART;VALUE=DATE:20261221",
        "DTEND;VALUE=DATE:20261224",
      ),
    ),
  );
  assert.deepEqual(a, {
    uid: "1",
    person: "Nicolas Couet",
    start: "2026-12-21",
    end: "2026-12-23",
  });
});

test("a folded, escaped summary and no DTEND: one day", () => {
  const [a] = parseAbsences(
    ics(
      event("SUMMARY:Absence - Côme de La Fou", " chardière\\, jr", "DTSTART;VALUE=DATE:20270102"),
    ),
  );
  assert.equal(a?.person, "Côme de La Fouchardière, jr");
  assert.equal(a?.start, "2027-01-02");
  assert.equal(a?.end, "2027-01-02");
});

test("timed absences: a half day by its start, a span by the days it touches", () => {
  const [am, pm, span] = parseAbsences(
    ics(
      event("UID:a", "SUMMARY:Absence - A", "DTSTART:20261221T090000", "DTEND:20261221T123000"),
      event("UID:b", "SUMMARY:Absence - B", "DTSTART:20261221T133000", "DTEND:20261221T180000"),
      event("UID:c", "SUMMARY:Absence - C", "DTSTART:20261221T000000", "DTEND:20261223T000000"),
    ),
  );
  assert.equal(am?.startHalf, "am");
  assert.equal(pm?.startHalf, "pm");
  assert.deepEqual(
    [span?.start, span?.end, span?.startHalf],
    ["2026-12-21", "2026-12-22", undefined],
  );
});

test("PayFit's half days, said in the DESCRIPTION of whole-day events", () => {
  const day = (uid: string, start: string, end: string, description: string) =>
    event(
      `UID:${uid}`,
      "SUMMARY:Absence - A",
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      `DESCRIPTION:${description}\\n\\nCet événement a été importé depuis votre calendrier PayFit.`,
    );
  const [morning, afternoon, span, whole, plain] = parseAbsences(
    ics(
      day("m", "20261221", "20261222", "21 déc. 2026 (matin)"),
      day("a", "20261221", "20261222", "21 déc. 2026 (après-midi)"),
      day(
        "s",
        "20261221",
        "20261224",
        "from: 21 déc. 2026 (après-midi)\\nto: 23 déc. 2026 (matin)",
      ),
      day(
        "w",
        "20261221",
        "20261224",
        "from: 21 déc. 2026 (matin)\\nto: 23 déc. 2026 (après-midi)",
      ),
      day("p", "20261221", "20261222", ""),
    ),
  );
  assert.deepEqual([morning?.startHalf, morning?.endHalf], ["am", "am"]);
  assert.deepEqual([afternoon?.startHalf, afternoon?.endHalf], ["pm", "pm"]);
  assert.deepEqual([span?.startHalf, span?.endHalf], ["pm", "am"]);
  assert.deepEqual([whole?.startHalf, whole?.endHalf], [undefined, undefined]);
  assert.equal(plain?.startHalf, undefined);
  const days = awayByDay(span ? [span] : [], null);
  assert.deepEqual(
    ["2026-12-21", "2026-12-22", "2026-12-23"].map((d) => days.get(d)?.[0]?.half),
    ["pm", undefined, "am"],
  );
});

test("an alarm inside the event does not overwrite its summary; unreadable events are skipped", () => {
  const list = parseAbsences(
    ics(
      event(
        "SUMMARY:Absence - A",
        "DTSTART;VALUE=DATE:20261221",
        "BEGIN:VALARM",
        "SUMMARY:Reminder",
        "END:VALARM",
      ),
      event("SUMMARY:Absence - B"),
    ),
  );
  assert.deepEqual(
    list.map((a) => a.person),
    ["A"],
  );
});

test("months: weeks from Monday, the range around a month", () => {
  const weeks = monthWeeks("2026-12");
  assert.equal(weeks[0]?.[0], null);
  assert.equal(weeks[0]?.[1], "2026-12-01");
  assert.ok(weeks.every((w) => w.length === 7));
  assert.equal(weeks.flat().filter(Boolean).length, 31);
  assert.deepEqual(monthRange("2026-12", 1, 2), ["2026-11", "2026-12", "2027-01", "2027-02"]);
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(monthsBetween("2026-12", "2027-01"), 1);
  assert.equal(monthsBetween("2026-12", "2025-12"), -12);
});

test("who is away each day: filtered, sorted, two halves make a day", () => {
  const by = awayByDay(
    [
      { uid: "1", person: "Zoé", start: "2026-12-21", end: "2026-12-22" },
      {
        uid: "2",
        person: "Alain",
        start: "2026-12-22",
        end: "2026-12-22",
        startHalf: "am",
        endHalf: "am",
      },
      {
        uid: "3",
        person: "Alain",
        start: "2026-12-22",
        end: "2026-12-22",
        startHalf: "pm",
        endHalf: "pm",
      },
      { uid: "4", person: "Hidden", start: "2026-12-22", end: "2026-12-22" },
    ],
    new Set(["Zoé", "Alain"]),
  );
  assert.deepEqual(by.get("2026-12-22"), [{ person: "Alain" }, { person: "Zoé" }]);
  assert.deepEqual(by.get("2026-12-21"), [{ person: "Zoé" }]);
  assert.equal(initials("Jean-Paul Mulin"), "JPM");
});

test("the worker form: https only, a token without spaces", () => {
  assert.deepEqual(parseWorkerConfig({ workerUrl: " https://w.example.dev/ ", token: " abc " }), {
    ok: true,
    config: { workerUrl: "https://w.example.dev", token: "abc" },
  });
  const bad = parseWorkerConfig({ workerUrl: "http://w.example.dev", token: "a b" });
  assert.ok(!bad.ok && bad.issues.length === 2);
});

test("the people shown: kept, forgotten, a broken entry read as everyone", () => {
  const m = new Map<string, string>();
  const s = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
  assert.equal(readShown(s), null);
  writeShown(["A"], s);
  assert.deepEqual(readShown(s), ["A"]);
  writeShown(null, s);
  assert.equal(readShown(s), null);
  m.set("#core-nexus/cycles/shown", "{");
  assert.equal(readShown(s), null);
});

test("the worker JSON: the same schema, strict fields, back and forth", () => {
  const config = { workerUrl: "https://w.example.dev", token: "abc" };
  assert.deepEqual(parseWorkerConfigJson(exportWorkerConfig(config)), { ok: true, config });
  const extra = parseWorkerConfigJson(
    '{"version":1,"workerUrl":"https://w.example.dev","token":"t","name":"x"}',
  );
  assert.ok(!extra.ok && extra.issues[0]?.path === "name");
  const old = parseWorkerConfigJson('{"workerUrl":"https://w.example.dev","token":"t"}');
  assert.ok(!old.ok && old.issues[0]?.path === "version");
  assert.ok(!parseWorkerConfigJson("[]").ok);
  assert.ok(!parseWorkerConfigJson("{").ok);
  const admin = { workerUrl: "https://w.example.dev", token: "abc", adminToken: "def" };
  assert.deepEqual(parseWorkerConfigJson(exportWorkerConfig(admin)), { ok: true, config: admin });
  assert.deepEqual(parseWorkerConfig({ ...config, adminToken: "  " }), { ok: true, config });
  const empty = parseWorkerConfigJson(
    '{"version":1,"workerUrl":"https://w.example.dev","token":"t","adminToken":""}',
  );
  assert.ok(!empty.ok && empty.issues[0]?.path === "adminToken");
  const query = parseWorkerConfig({ workerUrl: "https://w.example.dev/?token=t", token: "t" });
  assert.ok(!query.ok && query.issues[0]?.path === "workerUrl");
});

test("blocks of three months: the months in view, the days asked of the worker", () => {
  assert.deepEqual(["2026-01", "2026-03", "2026-04", "2026-12"].map(blockOf), [
    "2026-01",
    "2026-01",
    "2026-04",
    "2026-10",
  ]);
  assert.deepEqual(blocksBetween("2026-11", "2027-02"), ["2026-10", "2027-01"]);
  assert.deepEqual(blockDays("2026-10"), { from: "2026-10-01", to: "2026-12-31" });
  assert.deepEqual(blockDays("2028-01"), { from: "2028-01-01", to: "2028-03-31" });
});

test("the subscription URL carries the token, the teams or the people, encoded", () => {
  const url = new URL(
    subscriptionUrl(
      { workerUrl: "https://w.example.dev", token: "t0k" },
      { teams: ["pixar", "seecte"], name: "Absences équipe" },
    ),
  );
  assert.equal(url.pathname, "/calendar.ics");
  assert.equal(url.searchParams.get("token"), "t0k");
  assert.equal(url.searchParams.get("team"), "pixar,seecte");
  assert.equal(url.searchParams.get("people"), null);
  assert.equal(url.searchParams.get("name"), "Absences équipe");
});

test("an empty choice never makes everyone's subscription", () => {
  const config = { workerUrl: "https://w.example.dev", token: "t0k" };
  assert.throws(() => subscriptionUrl(config, { people: [] }));
  assert.throws(() => subscriptionUrl(config, { teams: [] }));
});
