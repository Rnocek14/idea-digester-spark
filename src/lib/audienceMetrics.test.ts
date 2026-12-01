import {describe,it,expect} from "vitest";
import {readingMetrics} from "./audienceMetrics";
describe("reader activity",()=>{
 it("counts browsers rather than claiming individual people or bots",()=>{
  const row=(id:string,event_type:string,occurred_at:string,entity_type="guide")=>({session_id:id,event_type,occurred_at,path:"/",entity_type});
  const result=readingMetrics([row("a","homepage_impression","2026-12-01T22:00:00Z"),row("a","detail_read_complete","2026-12-02T02:00:00Z"),row("a","homepage_click","2026-12-02T18:00:00Z","community_question"),row("b","detail_view","2026-12-01T19:00:00Z"),row("anon","detail_view","2026-12-01T19:00:00Z")]);
  expect(result).toEqual({browsers:2,returning:1,engaged:1,question:1,returningPct:50});
 });
 it("keeps no sample distinct from zero returning",()=>expect(readingMetrics([]).returningPct).toBeNull());
});
