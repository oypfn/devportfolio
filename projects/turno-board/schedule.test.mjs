import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, dateKey, duration, minutes, monday, overlaps, toCsv, validateShift } from "./schedule.mjs";

const shift = { person: "Ane", date: "2026-11-28", start: "09:00", end: "13:00" };

test("week begins on Monday, including year boundaries", () => {
  const start = monday(new Date(2027, 0, 3));
  assert.equal(dateKey(start), "2026-12-28");
  assert.equal(dateKey(addDays(start, 6)), "2027-01-03");
});

test("adjacent shifts are allowed but intersecting shifts are rejected", () => {
  assert.equal(overlaps(shift, { ...shift, person: "ANE", start: "12:30", end: "14:00" }), true);
  assert.equal(overlaps(shift, { ...shift, start: "13:00", end: "14:00" }), false);
  assert.equal(overlaps(shift, { ...shift, date: "2026-11-29" }), false);
  assert.equal(minutes("12:30") - minutes("09:00"), 210);
});

test("CSV escapes quotes and neutralizes spreadsheet formulas in names", () => {
  assert.match(toCsv([{ ...shift, person: '=A1,"x"' }]), /"'=A1,""x"""/);
});

test("a night shift overlaps the following day and preserves its duration", () => {
  const night = { ...shift, date: "2026-12-31", start: "22:00", end: "06:00", person: "María" };
  assert.equal(duration(night), 480);
  assert.equal(overlaps(night, { ...night, date: "2027-01-01", start: "05:45", end: "08:00", person: "MARI\u0301A" }), true);
  assert.equal(overlaps(night, { ...night, date: "2027-01-01", start: "06:00", end: "08:00" }), false);
  assert.match(toCsv([night]), /,"Sí"$/);
});

test("invalid calendar dates, equal endpoints and blank names are rejected", () => {
  assert.notEqual(validateShift({ ...shift, date: "2026-02-29" }), "");
  assert.notEqual(validateShift({ ...shift, end: shift.start }), "");
  assert.notEqual(validateShift({ ...shift, person: "   " }), "");
  assert.equal(validateShift({ ...shift, date: "2028-02-29" }), "");
});
