import test from "node:test";
import assert from "node:assert/strict";
import {dueRestaurantSources,restaurantFailureCode,restaurantRunTotals,successfulRestaurantRun,restaurantBatchSize,hasRestaurantEvidence,type RestaurantSource} from "../../supabase/functions/_shared/restaurantSourceRecovery.ts";
const now=Date.parse("2026-12-02T18:00:00Z");
const ago=(h:number)=>new Date(now-h*3600000).toISOString();
const source=(id:string,over:Partial<RestaurantSource>={}):RestaurantSource=>({id,name:id,category:"restaurant",city_id:"default",type:"diy-scrape",status:"active",last_fetched_at:null,last_successful_fetch_at:null,fetch_frequency_minutes:10080,...over});
test("due selection is bounded, city scoped and fair to never attempted sources",()=>{
 const rows=[source("recent-fail",{last_fetched_at:ago(1),last_error_code:"restaurant_dns"}),source("old-fail",{last_fetched_at:ago(36)}),source("new"),source("other",{city_id:"other"}),source("paused",{status:"inactive"}),source("generic",{type:"scrape"}),source("fresh",{last_fetched_at:ago(24),last_successful_fetch_at:ago(24)})];
 assert.deepEqual(dueRestaurantSources(rows,now,50).map(x=>x.id),["new","old-fail"]);
});
test("failed attempts cool down without advancing the weekly success clock",()=>{
 const row=source("old",{last_fetched_at:ago(13),last_successful_fetch_at:ago(170)});
 assert.equal(dueRestaurantSources([row],now).length,1);
 assert.equal(dueRestaurantSources([{...row,last_fetched_at:ago(1)}],now).length,0);
 assert.equal(dueRestaurantSources([{...row,last_fetched_at:ago(2),last_successful_fetch_at:ago(2)}],now).length,0);
 assert.equal(dueRestaurantSources([{...row,last_fetched_at:ago(-1)}],now).length,0);
});
test("HTTP success alone and partial batches never count as a successful refresh",()=>{
 for(const x of [{success:true},{success:true,processed:0,successful:0},{success:true,processed:2,successful:1},{success:false,processed:1,successful:1},null])assert.equal(successfulRestaurantRun(x),false);
 assert.equal(successfulRestaurantRun({success:true,processed:1,successful:1}),true);
 assert.deepEqual(restaurantRunTotals([{success:true},{success:false}]),{success:false,processed:2,successful:1,failed:1});
 assert.equal(restaurantRunTotals([]).success,false);
 assert.equal(restaurantBatchSize(50),2);assert.equal(restaurantBatchSize(-1),1);
});
test("classifies real DNS, HTTP and extraction failures",()=>{
 assert.equal(restaurantFailureCode("dns error: failed to lookup address information"),"restaurant_dns");
 assert.equal(restaurantFailureCode("HTTP 404"),"restaurant_not_found");
 assert.equal(restaurantFailureCode("HTTP 429"),"restaurant_blocked");
 assert.equal(restaurantFailureCode("No extraction data"),"restaurant_empty");
 assert.equal(restaurantFailureCode("Database write failed"),"restaurant_write");
});
test("an unsupported or partial quote does not qualify as source evidence",()=>{
 assert.equal(hasRestaurantEvidence("Friday fish fry from 5 PM","Our Friday fish fry from 5 PM. Call ahead."),true);
 assert.equal(hasRestaurantEvidence("Friday fish fry from 5 PM","Friday fish fry from 7 PM."),false);
 assert.equal(hasRestaurantEvidence(undefined,"Friday fish fry"),false);
 assert.equal(hasRestaurantEvidence("fish fry","fish fry"),false);
});
