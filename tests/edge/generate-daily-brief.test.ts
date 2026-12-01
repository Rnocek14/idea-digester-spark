import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { installDeno, createMockSupabase, installFetchMock, jsonResponse, makeRequest, callsFor, importBundle, TEST_ENV, type QueryCall, type Resolver } from "./harness.ts";

const deno = installDeno({ ...TEST_ENV, EDITORIAL_GENERATION_SECRET: "editorial-test", LOVABLE_API_KEY: "lovable-test", OPENAI_API_KEY: "backup-test" });
let calls: QueryCall[] = [];
let existing: Record<string, unknown> | null = null;
let failRead = false;
let failWrite = false;
let schedulerAllowed=false;
let stories = [
  { id: "local", title: "Lake Geneva library expands hours", content: "Library news.", category: "news" },
  { id: "outside", title: "Kenosha officials announce new plans", content: "Kenosha story.", summary: "Lake Geneva readers may be interested.", category: "news" },
];
const resolver: Resolver = q => {
  if(q.table==="rpc:verify_brief_schedule_secret")return {data:schedulerAllowed};
  if (q.table === "city_config") return { data: null };
  if (q.table === "daily_briefs" && q.op === "select") return { data: existing };
  if (q.table === "daily_briefs" && q.op === "upsert") return failWrite ? { error: { message: "write failed" } } : {};
  if (q.table === "content_queue") {
    if (failRead) return { error: { message: "feed unavailable" } };
    if (q.filters.some(f => f.m === "eq" && f.args[0] === "event_date")) return { data: [] };
    return { data: stories };
  }
  return {};
};
(globalThis as Record<string, unknown>).__createMockSupabase = () => createMockSupabase(q => { calls.push(q); return resolver(q); }).client;
await importBundle("generate-daily-brief");
const handler = deno.handler();
let requests: ReturnType<typeof installFetchMock>;
beforeEach(() => {
  calls = []; existing = null; failRead = false; failWrite = false; schedulerAllowed=false;
  requests = installFetchMock([
    { match: u => u.includes("ai.gateway.lovable.dev"), respond: () => new Response("quota", { status: 403 }) },
    { match: u => u.includes("api.openai.com"), respond: () => new Response("quota", { status: 429 }) },
  ]);
});
const invoke = (body: unknown = {}, headers = { "X-Editorial-Secret": "editorial-test" }) => handler(makeRequest("/", { body, headers }));
const writes = () => callsFor(calls, "daily_briefs", "upsert");
test("untrusted bearer and missing credentials cannot call providers or write", async () => {
  for (const headers of [{ Authorization: "Bearer random" }, { Authorization: `Bearer ${TEST_ENV.SUPABASE_ANON_KEY}` }, {}]) {
    const res = await handler(makeRequest("/", { body: { force: true }, headers }));
    assert.equal(res.status, 401);
  }
  assert.equal(calls.length, 0); assert.equal(requests.requests.length, 0);
});
test("authorized request persists only local source headlines when both providers fail", async () => {
  const res = await invoke();
  assert.equal(res.status, 200);
  assert.equal((await res.json()).mode, "source_headlines");
  assert.equal(requests.requests.length, 2);
  const row = writes()[0].payload as Record<string, unknown>;
  assert.equal(row.status, "published");
  assert.deepEqual(row.mentioned_story_ids, ["local"]);
  assert.match(String(row.body), /Lake Geneva library expands hours/);
  assert.doesNotMatch(String(row.body), /Kenosha/);
  assert.equal(row.generation_error, "lovable_http_403; openai_http_429");
});
test("failed feed read does not manufacture a quiet edition", async () => {
  failRead = true;
  assert.equal((await invoke()).status, 500);
  assert.equal(writes().length, 0);
  assert.equal(requests.requests.length, 0);
});
test("failed forced retry preserves an existing AI edition", async () => {
  existing = { status: "published", model: "gpt-4o-mini" };
  const res = await invoke({ force: true });
  assert.equal((await res.json()).reason, "preserved_existing_edition");
  assert.equal(writes().length, 0);
});
test("fallback edition can be upgraded on the next authorized run", async () => {
  existing = { status: "published", model: "source_headlines" };
  installFetchMock([{ match: u => u.includes("ai.gateway.lovable.dev"), respond: () => jsonResponse({ choices: [{ message: { content: "The library has expanded its hours." } }] }) }]);
  const res = await handler(makeRequest("/", { body: {}, headers: { Authorization: `Bearer ${TEST_ENV.SUPABASE_SERVICE_ROLE_KEY}` } }));
  assert.equal((await res.json()).mode, "ai");
  const row = writes()[0].payload as Record<string, unknown>;
  assert.equal(row.model, "google/gemini-2.5-flash");
  assert.equal(row.generation_error, null);
});
test("failed persistence is reported as a failed request", async () => {
  failWrite = true;
  assert.equal((await invoke()).status, 500);
});

test("scheduler authentication probe is read-only and requires the verified digest",async()=>{
 const headers={"X-Brief-Schedule-Secret":"a".repeat(64)};
 const blocked=await invoke({auth_probe:true},headers as any);assert.equal(blocked.status,401);
 schedulerAllowed=true;
 const ok=await invoke({auth_probe:true},headers as any);
 assert.equal(ok.status,200);assert.equal((await ok.json()).scope,"brief_generation_only");
 assert.equal(writes().length,0);assert.equal(requests.requests.length,0);
 const lookup=callsFor(calls,"rpc:verify_brief_schedule_secret","rpc")[0]!;
 const payload=lookup.payload as Record<string,string>;
 assert.match(payload.candidate_sha256!,/^[a-f0-9]{64}$/);assert.notEqual(payload.candidate_sha256,headers["X-Brief-Schedule-Secret"]);
});
