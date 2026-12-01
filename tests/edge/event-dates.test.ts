import { test } from "node:test";
import assert from "node:assert/strict";
import { sourceEventDate, explicitEventDate, nextRecurringEventDate } from "../../supabase/functions/_shared/eventDates.ts";
test("explicit organizer date wins over recurring weekday language", () => {
  assert.equal(sourceEventDate("Ladies Night - December 9, 2026", "Wednesdays are for Ladies Night!"), "2026-12-09");
});
test("tourism calendar date ranges stay anchored to the original start", () => {
  assert.equal(sourceEventDate("Thanksgiving Brunch Feast", "11/26/2026 to 11/26/2026 - Join us Thursday, November 26."), "2026-11-26");
  assert.equal(sourceEventDate("Festival", "12/4/2026 to 12/6/2026 - Downtown festival"), "2026-12-04");
});
test("invalid calendar dates are rejected", () => {
  assert.equal(explicitEventDate("February 30, 2026"), null);
  assert.equal(explicitEventDate("2026-02-29"), null);
  assert.equal(explicitEventDate("February 29, 2028"), "2028-02-29");
});
test("a weekday reference alone is not a recurring event", () => {
  assert.equal(nextRecurringEventDate("Council meets Friday", "The meeting happened last Friday.", "2026-12-01"), null);
  assert.equal(nextRecurringEventDate("Music every Tuesday", "", "2026-12-01"), "2026-12-01");
  assert.equal(nextRecurringEventDate("Ladies Night", "Wednesdays are for Ladies Night", "2026-12-01"), "2026-12-02");
});
