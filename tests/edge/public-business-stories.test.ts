import test from "node:test";
import assert from "node:assert/strict";
import {projectPublicStory} from "../../supabase/functions/_shared/publicBusinessStory.ts";
import {installDeno,createMockSupabase,importBundle,makeRequest,TEST_ENV,type QueryCall} from "./harness.ts";
const id="11111111-1111-4111-8111-111111111111",approved="22222222-2222-4222-8222-222222222222";
const row={id,city_id:"default",status:"published",approved_by:approved,approved_at:"2026-01-01T00:00:00Z",published_at:"2026-01-02T00:00:00Z",business_name:"Fixture shop",headline:"A story from Main Street",final_body:"Approved public story.",raw_input:"private",ai_draft:"not approved",submitter_email:"private@example.test"};
test("public story projection requires real approval and final text and never leaks editorial fields",()=>{
 const result=projectPublicStory(row,"default",Date.parse("2026-02-01"));
 assert.equal(result?.body,"Approved public story.");
 for(const key of ["raw_input","ai_draft","submitter_email","approved_by","approved_at","city_id"])assert.ok(!(key in result!));
 for(const patch of [{status:"pending"},{status:"rejected"},{approved_by:null},{final_body:" "},{published_at:"2099-01-01"},{city_id:"other"}])assert.equal(projectPublicStory({...row,...patch},"default",Date.parse("2026-02-01")),null);
});
const deno=installDeno(TEST_ENV),calls:QueryCall[]=[];
(globalThis as Record<string,unknown>).__createMockSupabase=()=>createMockSupabase(q=>{calls.push(q);return {data:[row,{...row,status:"pending"},{...row,city_id:"other"}]}}).client;
await importBundle("public-business-stories");
const handler=deno.handler();
test("anonymous public endpoint restricts city and publication and returns only approved fields",async()=>{
 const response=await handler(makeRequest("/stories",{body:{city_id:"default",id}}));
 const body=await response.json();
 assert.equal(body.stories.length,1);assert.equal(body.stories[0].body,row.final_body);assert.equal(body.stories[0].submitter_email,undefined);
 const read=calls.find(c=>c.table==="business_stories");
 assert.ok(read?.filters.some(f=>f.m==="eq"&&f.args[0]==="city_id"&&f.args[1]==="default"));
 assert.ok(read?.filters.some(f=>f.m==="eq"&&f.args[0]==="status"&&f.args[1]==="published"));
 assert.ok(read?.filters.some(f=>f.m==="eq"&&f.args[0]==="id"&&f.args[1]===id));
 assert.ok(calls.every(c=>c.op==="select"));
 assert.equal((await handler(makeRequest("/stories",{body:{city_id:"default",id:"bad"}}))).status,400);
});
