import {test,beforeEach} from "node:test";
import assert from "node:assert/strict";
import {installDeno,createMockSupabase,makeRequest,TEST_ENV,importBundle,installFetchMock,jsonResponse,type QueryCall} from "./harness.ts";
const deno=installDeno(TEST_ENV);
let calls:QueryCall[]=[],configured=false,gate=true,finish=true,authorized=false;
const payload={pageId:"123",pageToken:"mock-secret",approvedHost:"lakegenevabrief.com",message:"Make local plans.",link:"https://lakegenevabrief.com/events?campaign=growth-weekly-20261203"};
(globalThis as Record<string,unknown>).__createMockSupabase=()=>createMockSupabase(q=>{
 calls.push(q);
 if(q.table==="rpc:brief_facebook_verify_worker")return {data:authorized};
 if(q.table==="rpc:brief_facebook_claim")return {data:configured?{attempt_id:"attempt",claim_token:"claim"}:null};
 if(q.table==="rpc:brief_facebook_payload")return {data:gate?payload:null};
 if(q.table==="rpc:brief_facebook_finish")return {data:finish};
 return {};
}).client;
await importBundle("brief-facebook-worker");const handler=deno.handler();
let provider:ReturnType<typeof installFetchMock>;
beforeEach(()=>{
 calls=[];configured=false;gate=true;finish=true;authorized=false;
 provider=installFetchMock([{match:u=>u.endsWith("/me?fields=id"),respond:()=>jsonResponse({id:"123"})},{match:u=>u.endsWith("/123/feed"),respond:()=>jsonResponse({id:"123_456"})}]);
});
const invoke=()=>handler(makeRequest("/",{body:{},headers:{Authorization:"Bearer "+TEST_ENV.SUPABASE_SERVICE_ROLE_KEY}}));
test("an anonymous or arbitrary bearer request cannot claim or post",async()=>{
 assert.equal((await handler(makeRequest("/",{body:{}}))).status,401);
 assert.equal((await handler(makeRequest("/",{body:{},headers:{Authorization:"Bearer random"}}))).status,401);
 assert.equal(calls.length,0);assert.equal(provider.requests.length,0);
});
test("disabled or empty delivery queue is idle, not simulated success",async()=>{
 const r=await invoke();assert.equal((await r.json()).status,"idle");assert.equal(provider.requests.length,0);
});
test("configured claim checks gate, calls provider, saves receipt and omits secrets from response",async()=>{
 configured=true;const r=await invoke();assert.equal(r.status,200);
 const result=await r.json();assert.equal(result.status,"accepted");assert.equal(provider.requests.length,2);
 assert.equal((calls.at(-1)?.payload as Record<string,unknown>).p_provider_id,"123_456");
 assert.ok(!JSON.stringify(result).includes(payload.pageToken));
});
test("closed preflight gate blocks delivery",async()=>{
 configured=true;gate=false;const r=await invoke();assert.equal((await r.json()).status,"blocked");
 assert.equal(provider.requests.length,0);assert.equal((calls.at(-1)?.payload as Record<string,unknown>).p_status,"blocked");
});
test("lost persistence is reported as uncertain rather than retry",async()=>{
 configured=true;finish=false;const r=await invoke();assert.equal(r.status,503);assert.equal((await r.json()).status,"uncertain");assert.equal(provider.requests.length,2);
});
test("dedicated scheduler credential is hashed and restricted to verified callers",async()=>{
 const headers={"X-Brief-Facebook-Worker":"a".repeat(64)};
 assert.equal((await handler(makeRequest("/",{body:{},headers}))).status,401);
 assert.equal(provider.requests.length,0);
 authorized=true;const r=await handler(makeRequest("/",{body:{},headers}));assert.equal((await r.json()).status,"idle");
 const hash=(calls[0].payload as Record<string,string>).candidate_sha256;assert.match(hash!,/^[a-f0-9]{64}$/);assert.notEqual(hash,headers["X-Brief-Facebook-Worker"]);
});
