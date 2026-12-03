import test from "node:test";
import assert from "node:assert/strict";
import {restaurantCandidate,permittedProbeUrl,probeRestaurantCandidate} from "../../supabase/functions/_shared/restaurantSourceProbe.ts";
import {isHumanReviewedDeal} from "../../supabase/functions/_shared/restaurantSourceRecovery.ts";
import {installDeno,createMockSupabase,installFetchMock,importBundle,makeRequest,TEST_ENV,type QueryCall} from "./harness.ts";
const c=restaurantCandidate("oakfire")!;
const html=(text:string)=>new Response("<html><body>"+text+"</body></html>",{headers:{"Content-Type":"text/html"}});
test("candidate URL restrictions exclude arbitrary hosts, protocols, credentials and ports",()=>{
 assert.equal(permittedProbeUrl("https://oakfire.pizza/visit",c),true);
 for(const u of ["http://oakfire.pizza/visit","https://oakfire.pizza.evil.test","https://oakfire.pizza:8443","https://user@oakfire.pizza","https://127.0.0.1/"])assert.equal(permittedProbeUrl(u,c),false);
 assert.equal(restaurantCandidate("https://evil.test"),undefined);
});
test("200 challenge pages and misleading script text never count as reached identity",async()=>{
 const blocked=await probeRestaurantCandidate(c,async()=>html("One moment, please... Verify you are human.") as any);
 assert.equal(blocked.status,"blocked");
 const missing=await probeRestaurantCandidate(c,async()=>html("<script>Oakfire Lake Geneva</script>"+"Unrelated page content ".repeat(8)) as any);
 assert.equal(missing.status,"identity_missing");
 const reached=await probeRestaurantCandidate(c,async()=>html("Oakfire in Lake Geneva. "+"A restaurant website with local information. ".repeat(4)) as any);
 assert.equal(reached.status,"reachable");
});
test("redirects stay on the candidate host and error statuses remain distinct",async()=>{
 let count=0;
 const blocked=await probeRestaurantCandidate(c,async()=>{count++;return new Response(null,{status:302,headers:{location:"https://private.example/"}})});
 assert.equal(blocked.status,"redirect_review");assert.equal(count,1);
 const ok=await probeRestaurantCandidate(c,async()=>{count++;return count===2?new Response(null,{status:301,headers:{location:"https://oakfire.pizza/visit"}}):html("Oakfire Lake Geneva. "+"Business information ".repeat(7))});
 assert.equal(ok.status,"reachable");
 const error=await probeRestaurantCandidate(c,async()=>new Response(null,{status:429}) as any);assert.equal(error.status,"blocked");
});
test("manual_verified is protected along with other human-review states",()=>{
 for(const status of ["manual_verified","verified","community_verified"])assert.equal(isHumanReviewedDeal(status),true);
 for(const status of ["unverified","outdated",null])assert.equal(isHumanReviewedDeal(status),false);
});
const env={...TEST_ENV},deno=installDeno(env),calls:QueryCall[]=[];
(globalThis as Record<string,unknown>).__createMockSupabase=()=>createMockSupabase(q=>{calls.push(q);if(q.table==="sources")return {data:[{id:"s1",name:"Oakfire",url:"https://old.example",status:"active",last_successful_fetch_at:null}]};return {data:null}}).client;
await importBundle("restaurant-source-probe");
const handler=deno.handler(),headers={Authorization:"Bearer "+TEST_ENV.SUPABASE_SERVICE_ROLE_KEY};
test("probe rejects anonymous and nonadmin calls before network requests",async()=>{
 const network=installFetchMock([]);
 assert.equal((await handler(makeRequest("/probe",{body:{action:"probe",key:"oakfire"}}))).status,401);
 (globalThis as Record<string,unknown>).__mockAuthUser={id:"normal-user"};
 assert.equal((await handler(makeRequest("/probe",{headers:{Authorization:"Bearer user-token"},body:{action:"probe",key:"oakfire"}}))).status,403);
 delete (globalThis as Record<string,unknown>).__mockAuthUser;
 assert.equal(network.requests.length,0);
});
test("list and probe are read-only and arbitrary URLs are rejected",async()=>{
 calls.length=0;
 const net=installFetchMock([{match:u=>u===c.url,respond:()=>html("Oakfire Lake Geneva. "+"Business information ".repeat(7))}]);
 const listed=await handler(makeRequest("/probe",{headers,body:{action:"list"}}));
 const body=await listed.json();assert.equal(body.candidates.find((r:any)=>r.key==="oakfire").registered[0].id,"s1");assert.equal(net.requests.length,0);
 assert.equal((await handler(makeRequest("/probe",{headers,body:{action:"probe",key:"oakfire",url:"https://evil.test"}}))).status,400);
 assert.equal((await handler(makeRequest("/probe",{headers,body:{action:"probe",key:"unknown"}}))).status,404);
 const checked=await handler(makeRequest("/probe",{headers,body:{action:"probe",key:"oakfire"}}));assert.equal((await checked.json()).status,"reachable");
 assert.equal(net.requests.length,1);
 assert.ok(calls.every(q=>q.op==="select"));
});
