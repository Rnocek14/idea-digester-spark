import {test} from "node:test";
import assert from "node:assert/strict";
import {publishFacebookCalendar} from "../../supabase/functions/_shared/facebookPage.ts";
const input={pageId:"123",pageToken:"fake-test-token",approvedHost:"lakegenevabrief.com",message:"Make local plans.",link:"https://lakegenevabrief.com/events?campaign=growth-weekly-20261203"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status});
test("real Page Feed API call uses the approved page and token only in the header",async()=>{
 const calls:{url:string;init?:RequestInit}[]=[];
 const result=await publishFacebookCalendar(input,async(url,init)=>{calls.push({url:String(url),init});return calls.length===1?json({id:"123"}):json({id:"123_456"});});
 assert.equal(result.status,"accepted");assert.equal(result.providerId,"123_456");
 assert.equal(calls.length,2);assert.equal(calls[0].url,"https://graph.facebook.com/v26.0/me?fields=id");
 assert.equal(calls[1].url,"https://graph.facebook.com/v26.0/123/feed");assert.equal(calls[1].init?.method,"POST");
 assert.equal(new Headers(calls[1].init?.headers).get("Authorization"),"Bearer fake-test-token");
 assert.equal((calls[1].init?.body as URLSearchParams).get("link"),input.link);
 assert.ok(!String(calls[1].init?.body).includes(input.pageToken));
});
test("cross-city links and noncalendar drafts never call the provider",async()=>{
 let calls=0;const request=async()=>{calls++;return json({});};
 for(const link of ["https://other.example/events?campaign=growth-weekly-20261203","http://lakegenevabrief.com/events?campaign=growth-weekly-20261203","https://lakegenevabrief.com/events/abc?campaign=growth-weekly-20261203","https://lakegenevabrief.com/events?campaign=growth-weekly-20261203&x=1"])assert.equal((await publishFacebookCalendar({...input,link},request)).status,"blocked");
 assert.equal(calls,0);
});
test("a different account or invalid credential cannot publish",async()=>{
 let calls=0;const result=await publishFacebookCalendar(input,async()=>{calls++;return json({id:"999"});});
 assert.equal(calls,1);assert.equal(result.code,"page_identity_mismatch");
 assert.equal((await publishFacebookCalendar(input,async()=>json({error:"private"},401))).status,"blocked");
});
test("uncertain provider result does not retry and does not leak the response",async()=>{
 for(const output of [json({error:"private details"},503),json({}),new Response("not json")]){
  let calls=0;
  const result=await publishFacebookCalendar(input,async()=>++calls===1?json({id:"123"}):output);
  assert.equal(result.status,"uncertain");assert.equal(calls,2);assert.ok(!JSON.stringify(result).includes("private"));
 }
 let calls=0;const result=await publishFacebookCalendar(input,async()=>{if(++calls===1)return json({id:"123"});throw Error("timeout");});
 assert.equal(result.status,"uncertain");assert.equal(calls,2);
});
test("explicit provider rejection is distinct from acceptance",async()=>{
 let calls=0;const result=await publishFacebookCalendar(input,async()=>++calls===1?json({id:"123"}):json({error:"private"},403));
 assert.deepEqual(result,{status:"failed",code:"page_post_http_403"});
});
