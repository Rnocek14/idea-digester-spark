import {describe,it,expect} from "vitest";
import {sourceFreshness} from "./sourceFreshness";
const now=Date.parse("2026-12-02T12:00:00Z");
const ago=(minutes:number)=>new Date(now-minutes*60000).toISOString();
describe("source freshness",()=>{
 it("never counts a failed recent fetch as healthy",()=>{
  expect(sourceFreshness({status:"active",last_fetched_at:ago(1),last_successful_fetch_at:null},now).status).toBe("critical");
  expect(sourceFreshness({status:"active",last_fetched_at:ago(1),last_successful_fetch_at:ago(30),last_error_code:"empty_content",fetch_frequency_minutes:60},now).status).toBe("warning");
 });
 it("respects weekly restaurant schedules and hourly news schedules",()=>{
  expect(sourceFreshness({status:"active",last_successful_fetch_at:ago(5*1440),fetch_frequency_minutes:10080},now).status).toBe("healthy");
  expect(sourceFreshness({status:"active",last_successful_fetch_at:ago(180),fetch_frequency_minutes:60},now).status).toBe("warning");
  expect(sourceFreshness({status:"active",last_successful_fetch_at:ago(300),fetch_frequency_minutes:60},now).status).toBe("critical");
 });
 it("distinguishes disabled, inactive and never-verified records",()=>{
  expect(sourceFreshness({status:"error",last_successful_fetch_at:ago(1)},now).status).toBe("critical");
  expect(sourceFreshness({status:"inactive",last_successful_fetch_at:null},now).status).toBe("dormant");
  expect(sourceFreshness({status:"active",last_successful_fetch_at:"bad date"},now).status).toBe("critical");
  expect(sourceFreshness({status:"active",last_successful_fetch_at:ago(-60)},now).status).toBe("critical");
 });
});
