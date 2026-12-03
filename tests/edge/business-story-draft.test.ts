import test,{beforeEach} from "node:test";
import assert from "node:assert/strict";
import {installDeno,createMockSupabase,installFetchMock,importBundle,makeRequest,jsonResponse,TEST_ENV,type QueryCall} from "./harness.ts";
const env={...TEST_ENV,OPENAI_API_KEY:"mock-key"},deno=installDeno(env),calls:QueryCall[]=[];
const id="11111111-1111-4111-8111-111111111111";
let status="pending",allowWrite=true;
(globalThis as Record<string,unknown>).__createMockSupabase=()=>createMockSupabase(q=>{calls.push(q);if(q.table==="business_stories"&&q.op==="select")return {data:{id,city_id:"default",status,updated_at:"2026-12-02T00:00:00Z",business_name:"Fixture",story_type:"event",headline:"A local event",raw_input:"Verified public details of a local event.",owner_quote:null,submitter_email:"private@example.test"}};if(q.table==="business_stories"&&q.op==="update")return {data:allowWrite?{id}:null};return {data:null}}).client;
await importBundle("generate-business-story");
const handler=deno.handler(),headers={Authorization:"Bearer "+TEST_ENV.SUPABASE_SERVICE_ROLE_KEY};
beforeEach(()=>{calls.length=0;status="pending";allowWrite=true;delete (globalThis as Record<string,unknown>).__mockAuthUser});
test("draft generation cannot be called anonymously or by a non-admin",async()=>{
 const net=installFetchMock([]);
 assert.equal((await handler(makeRequest("/draft",{body:{story_id:id}}))).status,401);
 (globalThis as Record<string,unknown>).__mockAuthUser={id:"ordinary-user"};
 assert.equal((await handler(makeRequest("/draft",{headers:{Authorization:"Bearer user-token"},body:{story_id:id}}))).status,403);
 assert.equal(net.requests.length,0);
 assert.ok(calls.every(q=>q.table!=="business_stories"));
});
test("published and rejected stories are not regenerated",async()=>{
 const net=installFetchMock([]);
 for(const s of ["published","rejected","archived","approved"]){status=s;assert.equal((await handler(makeRequest("/draft",{headers,body:{story_id:id}}))).status,409)}
 assert.equal(net.requests.length,0);assert.ok(calls.every(q=>q.op==="select"));
});
test("drafts are city-scoped and conditionally saved without publishing or sending contact data",async()=>{
 const net=installFetchMock([{match:u=>u.includes("api.openai.com"),respond:()=>jsonResponse({choices:[{message:{content:"A reviewed local event draft."}}]})}]);
 const response=await handler(makeRequest("/draft",{headers,body:{story_id:id}}));
 assert.equal(response.status,200);
 assert.equal((await response.json()).ok,true);
 const request=String(net.requests[0].init?.body);
 assert.ok(!request.includes("private@example.test"));
 const update=calls.find(q=>q.table==="business_stories"&&q.op==="update");
 assert.equal((update?.payload as any).status,"ai_drafted");
 assert.ok(update?.filters.some(f=>f.m==="eq"&&f.args[0]==="updated_at"));
 assert.ok(update?.filters.some(f=>f.m==="eq"&&f.args[0]==="city_id"&&f.args[1]==="default"));
 assert.ok(!("published_at" in (update?.payload as any)));
});
test("a concurrently changed draft cannot be overwritten",async()=>{
 allowWrite=false;
 installFetchMock([{match:u=>u.includes("api.openai.com"),respond:()=>jsonResponse({choices:[{message:{content:"Draft."}}]})}]);
 assert.equal((await handler(makeRequest("/draft",{headers,body:{story_id:id}}))).status,409);
});
