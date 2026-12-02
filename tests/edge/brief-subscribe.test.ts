import {test,beforeEach} from "node:test";
import assert from "node:assert/strict";
import {installDeno,createMockSupabase,makeRequest,TEST_ENV,importBundle,installFetchMock,jsonResponse,type QueryCall} from "./harness.ts";
const deno=installDeno({...TEST_ENV,BRIEF_TURNSTILE_SECRET:"mock-captcha",RESEND_API_KEY:"mock-resend",BRIEF_SIGNUP_FROM:"Brief <test@example.test>"});
let calls:QueryCall[]=[],outcome="reserved",bot=true,hostname="lakegenevabrief.com",action="brief_signup",providerStatus=200,confirmed=true;
let provider:ReturnType<typeof installFetchMock>;
(globalThis as Record<string,unknown>).__createMockSupabase=()=>createMockSupabase(q=>{
 calls.push(q);
 if(q.table==="rpc:brief_signup_claim")return {data:{outcome,request_id:"11111111-1111-4111-8111-111111111111"}};
 if(q.table==="rpc:brief_signup_finish")return {data:true};
 if(q.table==="rpc:brief_signup_confirm")return {data:confirmed};
 return {};
}).client;
await importBundle("brief-subscribe");const handler=deno.handler();
beforeEach(()=>{
 calls=[];outcome="reserved";bot=true;hostname="lakegenevabrief.com";action="brief_signup";providerStatus=200;confirmed=true;
 provider=installFetchMock([
 {match:u=>u.endsWith("/siteverify"),respond:()=>jsonResponse({success:bot,hostname,action})},
 {match:u=>u==="https://api.resend.com/emails",respond:()=>jsonResponse({id:"provider-accepted"},providerStatus)},
 ]);
});
const origin="https://lakegenevabrief.com";
const base={action:"request",city_id:"default",email:" Reader@Example.TEST ",source:"campaign:library-partner",referral:"reader-code",consent:"weekly-v1",challenge:"mock-turnstile-token"};
const invoke=(body:unknown,from=origin)=>handler(makeRequest("/",{body,headers:{Origin:from}}));
test("other origins, markets and invalid requests never call providers",async()=>{
 assert.equal((await invoke(base,"https://wrong.example")).status,403);
 assert.equal((await invoke({...base,city_id:"other"})).status,400);
 assert.equal((await invoke({...base,consent:"daily"})).status,400);
 assert.equal((await invoke({...base,email:"invalid"})).status,400);
 assert.equal(provider.requests.length,0);assert.equal(calls.length,0);
});
test("failed, wrong-host or wrong-action bot challenges do not reserve a send",async()=>{
 bot=false;assert.equal((await invoke(base)).status,400);
 bot=true;hostname="another.example";assert.equal((await invoke(base)).status,400);
 hostname="lakegenevabrief.com";action="other";assert.equal((await invoke(base)).status,400);
 assert.equal(calls.length,0);assert.equal(provider.requests.length,3);
});
test("new request sends one confirmation without creating an active subscriber",async()=>{
 const result=await invoke(base);assert.equal(result.status,202);assert.deepEqual(await result.json(),{accepted:true});
 assert.equal(provider.requests.length,2);
 assert.deepEqual(calls.map(c=>c.table),["rpc:brief_signup_claim","rpc:brief_signup_finish"]);
 const claim=calls[0].payload as Record<string,unknown>;
 assert.equal(claim.p_email,"reader@example.test");assert.equal(claim.p_source,base.source);assert.equal(claim.p_referral,base.referral);
 const mail=JSON.parse(String(provider.requests[1].init?.body));
 const match=mail.text.match(/confirm-subscription#token=([a-f0-9]{64})/);assert.ok(match);
 assert.notEqual(claim.p_token_hash,match[1]);assert.match(String(claim.p_token_hash),/^[a-f0-9]{64}$/);
 assert.equal(claim.p_token_hash,Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(match[1]))),b=>b.toString(16).padStart(2,"0")).join(""));
 assert.equal(new Headers(provider.requests[1].init?.headers).get("Idempotency-Key"),"brief-optin/11111111-1111-4111-8111-111111111111");
 assert.equal((calls[1].payload as Record<string,unknown>).p_state,"accepted");
});
test("duplicate or existing request is indistinguishable and does not send",async()=>{
 outcome="suppressed";const r=await invoke(base);assert.equal(r.status,202);assert.deepEqual(await r.json(),{accepted:true});assert.equal(provider.requests.length,1);
});
test("paused and capped requests never send",async()=>{
 outcome="paused";assert.equal((await invoke(base)).status,503);
 outcome="limited";assert.equal((await invoke(base)).status,429);
 assert.equal(provider.requests.length,2);
});
test("provider failures are recorded without an automatic retry",async()=>{
 providerStatus=503;const r=await invoke(base);assert.equal(r.status,202);
 assert.equal((calls.at(-1)?.payload as Record<string,unknown>).p_state,"uncertain");assert.equal(provider.requests.length,2);
 calls=[];provider.requests.length=0;providerStatus=403;await invoke(base);
 assert.equal((calls.at(-1)?.payload as Record<string,unknown>).p_state,"failed");assert.equal(provider.requests.length,2);
});
test("GET cannot confirm, and explicit confirmation uses only the token digest",async()=>{
 const token="a".repeat(64);
 const get=await handler(makeRequest("/?token="+token,{method:"GET",headers:{Origin:origin}}));assert.equal(get.status,405);assert.equal(calls.length,0);
 const r=await invoke({action:"confirm",city_id:"default",token});assert.equal(r.status,200);assert.deepEqual(await r.json(),{confirmed:true});
 assert.equal(calls[0].table,"rpc:brief_signup_confirm");
 assert.notEqual((calls[0].payload as Record<string,unknown>).p_token_hash,token);
 confirmed=false;assert.deepEqual(await(await invoke({action:"confirm",city_id:"default",token})).json(),{confirmed:false});
 assert.equal(provider.requests.length,0);
});
