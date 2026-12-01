import { test,beforeEach } from "node:test";
import assert from "node:assert/strict";
import { installDeno,createMockSupabase,makeRequest,TEST_ENV,importBundle,type QueryCall } from "./harness.ts";
import { scheduleOptions } from "../../supabase/functions/_shared/briefScheduleOptions.ts";
const deno=installDeno(TEST_ENV);
let allowed=false;let calls:QueryCall[]=[];
(globalThis as Record<string,unknown>).__createMockSupabase=()=>createMockSupabase(q=>{
 calls.push(q);return q.table==="rpc:verify_brief_schedule_secret"?{data:allowed}:{};
}).client;
await importBundle("autopilot-newsletter");
const daily=deno.handler();
await importBundle("autopilot-weekend-newsletter");
const weekend=deno.handler();
beforeEach(()=>{allowed=false;calls=[];});
test("scheduled requests cannot force regeneration or request email delivery",()=>{
 assert.deepEqual(scheduleOptions({force:true,sendNow:true,auth_probe:true},true),{authProbe:true,force:false,sendNow:false});
 assert.deepEqual(scheduleOptions({force:true,sendNow:true},false),{authProbe:false,force:true,sendNow:true});
});
test("each generator rejects missing or incorrect scheduler credentials",async()=>{
 for(const handler of [daily,weekend]){
  assert.equal((await handler(makeRequest("/",{body:{auth_probe:true}}))).status,401);
  assert.equal((await handler(makeRequest("/",{body:{auth_probe:true},headers:{"X-Brief-Schedule-Secret":"b".repeat(64)}}))).status,401);
 }
});
test("authorized scheduler probe does not write content or send email",async()=>{
 allowed=true;
 for(const handler of [daily,weekend]){
  const response=await handler(makeRequest("/",{body:{auth_probe:true,sendNow:true},headers:{"X-Brief-Schedule-Secret":"a".repeat(64)}}));
  assert.equal(response.status,200);assert.equal((await response.json()).scope,"newsletter_generation_only");
 }
 assert.ok(calls.length===2&&calls.every(c=>c.table==="rpc:verify_brief_schedule_secret"));
});
