import { test } from "node:test";
import assert from "node:assert/strict";
import { lakeGenevaLocality } from "../../supabase/functions/_shared/lakeGenevaLocality.ts";

test("actual city and county headlines have different tiers", () => {
  assert.equal(lakeGenevaLocality("Williams Bay approves park improvements").tier, 1);
  assert.equal(lakeGenevaLocality("Delavan library opens a new room").tier, 2);
  assert.equal(lakeGenevaLocality("Lake Geneva students travel to Kenosha").tier, 1);
});
test("regional headlines stay regional even with local words elsewhere", () => {
  for (const title of ["Milwaukee winter parking regulations begin Dec. 1", "City of Kenosha details winter plans", "MCTS winter bus schedule rolls out Sunday", "Racine events this week"]) {
    assert.equal(lakeGenevaLocality(title, "Lake Geneva Regional News").tier, 0, title);
  }
});
test("generic roundups and unsupported articles do not acquire local tiers", () => {
  assert.equal(lakeGenevaLocality("Top stories for Dec. 1, 2026", "Lake Geneva").tier, 0);
  assert.equal(lakeGenevaLocality("Lake Geneva neighbors: Obituaries for December 1").tier, 0);
  assert.equal(lakeGenevaLocality("National news", "Statewide discussion.").tier, 0);
  assert.equal(lakeGenevaLocality("A whirlwind of activity", "General news").tier, 0);
});
test("specific raw source excerpts can substantiate a generic headline", () => {
  assert.equal(lakeGenevaLocality("A new season of concerts", "The concerts will take place at PIER 290.").tier, 1);
  assert.equal(lakeGenevaLocality("A new library program", "The library in Elkhorn announced a program.").tier, 2);
});
