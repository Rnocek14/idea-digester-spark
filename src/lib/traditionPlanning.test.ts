import {describe,it,expect} from "vitest";
import {residentAgenda} from "./residentFlow";
import type {EventRow} from "./eventUtils";
describe("weekend planning",()=>{
 it("filters the weekend and week planner by actual event dates",()=>{
  const e=(date:string):EventRow=>({id:date,title:"Local activity",event_date:date,event_time:null,category:"community",original_url:null});
  const rows=["2026-12-01","2026-12-02","2026-12-04","2026-12-06","2026-12-08","2026-12-12"].map(e);
  expect(residentAgenda(rows,"2026-12-02","weekend").map(r=>r.event_date)).toEqual(["2026-12-04","2026-12-06"]);
  expect(residentAgenda(rows,"2026-12-02","week").map(r=>r.event_date)).toEqual(["2026-12-02","2026-12-04","2026-12-06","2026-12-08"]);
 });
});

import {townPhotoOfDay,townThenNow} from "./townAtmosphere";
describe("local photo traditions",()=>{
 it("uses dated credited photos only in the appropriate town",()=>{
  const pair=townThenNow("default")!;
  expect(pair.historical.caption).toContain("1900");expect(pair.recent.caption).toContain("2023");
  expect(pair.recent.credit).toBe("Wickanninish");
  expect(townPhotoOfDay("default","2026-12-02")?.id).not.toEqual(townPhotoOfDay("default","2026-12-03")?.id);
  expect(townThenNow("other")).toBeUndefined();
 });
});
