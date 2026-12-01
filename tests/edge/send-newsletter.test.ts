import { test,beforeEach } from "node:test";
import assert from "node:assert/strict";
import { installDeno,createMockSupabase,makeRequest,callsFor,TEST_ENV,importBundle,type QueryCall,type Resolver } from "./harness.ts";

const deno=installDeno({...TEST_ENV,RESEND_API_KEY:"mock-only"});
const baseEdition={id:"edition",city_id:"default",status:"ready",sent_at:null,edition_date:"2026-12-04",newsletter_type:"weekend",subject:"The Weekend Brief",html_body:"<a href='[UNSUBSCRIBE_URL]'>Unsubscribe</a>",text_body:"Unsubscribe [UNSUBSCRIBE_URL]",story_count:1,story_ids:["story"],metadata:{}};
const weekly={id:"weekly",email:"weekly@example.test",unsubscribe_token:"token-w",tags:[]};
const daily={id:"daily",email:"daily@example.test",unsubscribe_token:"token-d",tags:["daily-brief-opt-in"]};
let edition:Record<string,any>,settings:Record<string,boolean>,kill:boolean,claim:boolean,revoked:string[],providerFails:boolean,saveFails:boolean;
let calls:QueryCall[]=[],emails:any[]=[];
const getFilter=(q:QueryCall,name:string)=>q.filters.find(f=>f.args[0]===name)?.args[1];
const resolver:Resolver=q=>{
 if(q.table==="system_settings")return {data:{value:getFilter(q,"key")==="newsletter_kill_switch"?kill:settings}};
 if(q.table==="newsletters"&&q.op==="select")return {data:edition};
 if(q.table==="newsletters"&&q.op==="update"){
   const payload=q.payload as Record<string,unknown>;
   if(q.selectCols==="id"){
     if(!claim||edition.status!=="ready")return {data:null};
     edition={...edition,status:"error"};return {data:{id:"edition"}};
   }
   if(saveFails)return {error:{message:"persist failed"}};
   edition={...edition,...payload};return {};
 }
 if(q.table==="subscribers"&&q.op==="select"){
   const id=getFilter(q,"id");
   if(!id)return {data:[weekly,daily]};
   return {data:revoked.includes(String(id))?null:[weekly,daily].find(s=>s.id===id)||null};
 }
 return {};
};
(globalThis as Record<string,unknown>).__createMockSupabase=()=>createMockSupabase(q=>{calls.push(q);return resolver(q);}).client;
(globalThis as Record<string,unknown>).__resendSend=async (args:unknown)=>{emails.push(args);return providerFails?{data:null,error:{message:"mock rejected"}}:{data:{id:"provider-accepted"},error:null};};
await importBundle("send-newsletter");
const handler=deno.handler();
const invoke=()=>handler(makeRequest("/",{body:{newsletter_id:"edition"},headers:{Authorization:`Bearer ${TEST_ENV.SUPABASE_SERVICE_ROLE_KEY}`}}));
beforeEach(()=>{edition={...baseEdition};settings={enabled:true,newsletter_enabled:true};kill=false;claim=true;revoked=[];providerFails=false;saveFails=false;calls=[];emails=[];});
const fixDate=(t:any)=>t.mock.timers.enable({apis:["Date"],now:new Date("2026-12-03T15:00:00Z")});

test("untrusted request cannot send or mutate newsletter",async(t)=>{
 fixDate(t);const res=await handler(makeRequest("/",{body:{newsletter_id:"edition"}}));assert.equal(res.status,401);assert.equal(emails.length,0);assert.equal(callsFor(calls,"newsletters","update").length,0);
});
test("old editions, missing unsubscribe and kill switch fail before provider calls",async(t)=>{
 fixDate(t);edition.edition_date="2026-11-27";assert.equal((await invoke()).status,409);
 edition={...baseEdition,text_body:"no unsubscribe"};assert.equal((await invoke()).status,409);
 edition={...baseEdition};kill=true;assert.equal((await invoke()).status,409);
 assert.equal(emails.length,0);assert.equal(callsFor(calls,"newsletters","update").length,0);
});
test("weekly issue checks consent, claims once and records provider acceptance",async(t)=>{
 fixDate(t);revoked=["daily"];const result=await invoke();assert.equal(result.status,200);const payload=await result.json();assert.equal(payload.sent_count,1);assert.equal(payload.failed_count,1);
 assert.equal(emails.length,1);assert.equal(emails[0].to,weekly.email);assert.match(emails[0].html,/unsubscribe\?token=token-w/);
 assert.equal(edition.status,"sent");assert.equal(edition.metadata.delivery_accepted,1);
 assert.equal((await invoke()).status,409);assert.equal(emails.length,1);
 const q=callsFor(calls,"subscribers","select")[0]!;assert.ok(q.filters.some(f=>f.m==="is"&&f.args[0]==="city_id"&&f.args[1]===null));
});
test("daily edition requires explicit enablement and excludes weekly-only recipients",async(t)=>{
 fixDate(t);edition={...baseEdition,newsletter_type:"daily",edition_date:"2026-12-03"};
 assert.equal((await invoke()).status,409);assert.equal(emails.length,0);
 settings.daily_newsletter_send_enabled=true;
 const result=await invoke();assert.equal(result.status,200);assert.equal(emails.length,1);assert.equal(emails[0].to,daily.email);
});
test("failed claim prevents concurrent send; failed provider remains blocked",async(t)=>{
 fixDate(t);claim=false;assert.equal((await invoke()).status,409);assert.equal(emails.length,0);
 claim=true;providerFails=true;assert.equal((await invoke()).status,502);assert.equal(edition.status,"error");assert.equal(edition.sent_at,null);
 const n=emails.length;assert.equal((await invoke()).status,409);assert.equal(emails.length,n);
});
test("provider result write failure does not trigger an automatic retry",async(t)=>{
 fixDate(t);saveFails=true;const response=await invoke();assert.equal(response.status,500);assert.equal(edition.status,"error");const n=emails.length;assert.equal((await invoke()).status,409);assert.equal(emails.length,n);
});
