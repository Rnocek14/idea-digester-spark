import { test,beforeEach } from "node:test";
import assert from "node:assert/strict";
import { installDeno,createMockSupabase,makeRequest,TEST_ENV,importBundle,type QueryCall,installFetchMock } from "./harness.ts";
const deno=installDeno(TEST_ENV);
let calls:QueryCall[]=[];
let fail=false;
let external:ReturnType<typeof installFetchMock>;
(globalThis as Record<string,unknown>).__createMockSupabase=()=>createMockSupabase(q=>{
  calls.push(q);
  if(q.table==="rpc:brief_growth_plan")return fail?{error:{message:"not configured"}}:{data:{processed:1,drafts_created:2,mode:"review_only"}};
  if(q.table==="rpc:brief_signup_status")return {data:{confirmed_active:0,legacy_active:5,requests_enabled:false}};
  if(q.table==="rpc:brief_facebook_status")return {data:{enabled:false,configured_channels:0}};
  if(q.table==="rpc:brief_growth_status")return fail?{error:{message:"not configured"}}:{data:{mode:"review_only",enabled_markets:1,review_count:2,drafts:[]}};
  return {};
}).client;
await importBundle("brief-growth-control");
const handler=deno.handler();
beforeEach(()=>{calls=[];fail=false;external=installFetchMock([]);});
const invoke=(body:unknown)=>handler(makeRequest("/",{body,headers:{Authorization:`Bearer ${TEST_ENV.SUPABASE_SERVICE_ROLE_KEY}`}}));
test("unauthorized callers cannot see the queue or run the planner",async()=>{
  assert.equal((await handler(makeRequest("/",{body:{action:"plan_due"}}))).status,401);
  assert.equal((await handler(makeRequest("/",{body:{action:"status"},headers:{Authorization:"Bearer random"}}))).status,401);
  assert.equal(calls.length,0);
});
test("status is read-only",async()=>{
  const r=await invoke({action:"status"});assert.equal(r.status,200);
  assert.equal((await r.json()).status.review_count,2);
  assert.deepEqual(calls.map(c=>c.table),["rpc:brief_growth_status","rpc:brief_facebook_status","rpc:brief_signup_status"]);
  assert.equal(external.requests.length,0);
});
test("plan uses a bounded server-owned batch and never calls a delivery provider",async()=>{
  const r=await invoke({action:"plan_due",p_limit:999999,p_now:"1900-01-01",city_id:"other",sendNow:true});
  assert.equal(r.status,200);
  assert.deepEqual(calls[0].payload,{p_limit:50});
  assert.deepEqual(calls.map(c=>c.table),["rpc:brief_growth_plan","rpc:brief_growth_status","rpc:brief_facebook_status","rpc:brief_signup_status"]);
  assert.equal(external.requests.length,0);
});
test("publishing and email actions are not supported",async()=>{
  for(const action of ["publish","send","spend","enable_city"])assert.equal((await invoke({action})).status,400);
  assert.equal(calls.length,0);
});
test("uninstalled schema or failed planner is not reported as success",async()=>{
  fail=true;assert.equal((await invoke({action:"status"})).status,503);
  calls=[];assert.equal((await invoke({action:"plan_due"})).status,503);
  assert.equal(calls.length,1);
});
