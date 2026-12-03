import test,{beforeEach} from "node:test";
import assert from "node:assert/strict";
import {installDeno,createMockSupabase,installFetchMock,importBundle,makeRequest,jsonResponse,TEST_ENV,type QueryCall,type Resolver} from "./harness.ts";

const env={...TEST_ENV,OPENAI_API_KEY:"mock-ai-key"};
const workerShim=installDeno(env);
let resolver:Resolver=()=>undefined;
const calls:QueryCall[]=[];
(globalThis as Record<string,unknown>).__createMockSupabase=()=>createMockSupabase(q=>{calls.push(q);return resolver(q)}).client;
await importBundle("scrape-restaurant-diy");
const worker=workerShim.handler();
const coordinatorShim=installDeno(env);
await importBundle("daily-restaurant-scrape");
const coordinator=coordinatorShim.handler();
const headers={Authorization:"Bearer "+TEST_ENV.SUPABASE_SERVICE_ROLE_KEY};
const source={id:"s1",name:"Fixture Restaurant",url:"https://restaurant.test/",category:"restaurant",city_id:"default",status:"active",type:"diy-scrape",last_fetched_at:null,last_successful_fetch_at:null,metadata:{},fetch_frequency_minutes:10080};
beforeEach(()=>{calls.length=0;resolver=()=>undefined;delete (globalThis as Record<string,unknown>).__mockAuthUser});

test("anonymous and non-admin callers cannot trigger either paid worker",async()=>{
 const net=installFetchMock([]);
 for(const handler of [worker,coordinator]){
  assert.equal((await handler(makeRequest("/restaurant",{}))).status,401);
  (globalThis as Record<string,unknown>).__mockAuthUser={id:"normal-user"};
  assert.equal((await handler(makeRequest("/restaurant",{headers:{Authorization:"Bearer user-token"}}))).status,403);
 }
 assert.equal(net.requests.length,0);
 assert.equal(calls.filter(q=>q.op!=="select").length,0);
});
test("worker rejects missing or inactive explicit source without network requests",async()=>{
 const net=installFetchMock([]);
 const res=await worker(makeRequest("/restaurant",{headers,body:{source_id:"inactive"}}));
 assert.equal(res.status,404);
 assert.equal(net.requests.length,0);
 const read=calls.find(q=>q.table==="sources");
 assert.ok(read?.filters.some(f=>f.m==="eq"&&f.args[0]==="city_id"&&f.args[1]==="default"));
 assert.ok(read?.filters.some(f=>f.m==="eq"&&f.args[0]==="status"&&f.args[1]==="active"));
});
test("DNS failure records an attempt and failed job but never a successful fetch or public listing",async()=>{
 resolver=q=>{
  if(q.table==="sources"&&q.op==="select")return {data:[source]};
  if(q.table==="restaurant_scrape_jobs"&&q.op==="select")return {data:null};
  if(q.table==="restaurant_scrape_jobs"&&q.op==="insert")return {data:{id:"j1"}};
  if(q.table==="sources"&&q.op==="update")return {data:{id:"s1"}};
  return {};
 };
 const net=installFetchMock([{match:u=>u==="https://restaurant.test/",respond:()=>{throw Error("dns error: failed to lookup address information")}}]);
 const response=await worker(makeRequest("/restaurant",{headers,body:{source_id:"s1"}}));
 const body=await response.json();
 assert.equal(body.success,false);assert.equal(body.successful,0);
 assert.equal(body.results[0].error,"restaurant_dns");
 assert.ok(net.requests.length>0);
 const sourceUpdates=calls.filter(q=>q.table==="sources"&&q.op==="update").map(q=>q.payload as Record<string,unknown>);
 assert.ok(sourceUpdates.some(x=>typeof x.last_fetched_at==="string"));
 assert.ok(sourceUpdates.some(x=>x.last_error_code==="restaurant_dns"));
 assert.ok(sourceUpdates.every(x=>!("last_successful_fetch_at" in x)));
 assert.ok(calls.some(q=>q.table==="restaurant_scrape_jobs"&&q.op==="update"&&(q.payload as Record<string,unknown>).status==="failed"));
 assert.equal(calls.filter(q=>["restaurants","restaurant_deals","content_queue"].includes(q.table)).length,0);
});
test("coordinator does not syndicate failed or idle HTTP-200 scraper responses",async()=>{
 for(const payload of [{success:true,processed:1,successful:0},{success:false,processed:0,successful:0,idle:true}]){
  const net=installFetchMock([{match:u=>u.endsWith("/scrape-restaurant-diy"),respond:()=>jsonResponse(payload)}]);
  const result=await coordinator(makeRequest("/daily",{headers,body:{}}));
  assert.equal((await result.json()).success,false);
  assert.equal(net.requests.filter(q=>q.url.endsWith("/sync-dining-content-v2")).length,0);
 }
});
test("coordinator reports a partially failed downstream sync accurately",async()=>{
 const net=installFetchMock([
 {match:u=>u.endsWith("/scrape-restaurant-diy"),respond:()=>jsonResponse({success:true,processed:1,successful:1})},
 {match:u=>u.endsWith("/sync-dining-content-v2"),respond:()=>jsonResponse({success:true,synced:1,errors:["write failed"]})}
 ]);
 const response=await coordinator(makeRequest("/daily",{headers,body:{}}));
 const result=await response.json();
 assert.equal(result.success,false);assert.equal(result.results.scraper.success,true);assert.equal(result.results.sync.success,false);
 const input=JSON.parse(net.requests[0].init?.body as string);assert.equal(input.limit,1);
});
