import { test } from "node:test";
import assert from "node:assert/strict";
import { generateBriefBody } from "../../supabase/functions/_shared/briefBody.ts";
const input = { system: "Use only the source.", sourceBlock: "Lake Geneva library expands hours", headlines: ["Lake Geneva library expands hours"], lovableKey: "test", openAIKey: "test", lovableModel: "google/gemini-2.5-flash" };
const ok = () => new Response(JSON.stringify({ choices: [{ message: { content: "A new library schedule is available." } }] }), { status: 200 });
test("a 403 credit-limit response falls through to the configured backup", async () => {
  const calls: string[] = [];
  const result = await generateBriefBody(input, async (url) => {
    calls.push(String(url));
    return calls.length === 1 ? new Response("quota", { status: 403 }) : ok();
  });
  assert.equal(calls.length, 2);
  assert.equal(result.model, "gpt-4o-mini");
});
test("two failed providers publish only the supplied headline", async () => {
  const result = await generateBriefBody(input, async () => new Response("provider details", { status: 429 }));
  assert.equal(result.model, "source_headlines");
  assert.equal(result.body, "Recent local headlines:\n\n• Lake Geneva library expands hours");
  assert.equal(result.error, "lovable_http_429; openai_http_429");
});
test("malformed JSON or empty content falls back without inventing facts", async () => {
  let calls = 0;
  const result = await generateBriefBody(input, async () => {
    calls++;
    return calls === 1 ? new Response("not json") : new Response(JSON.stringify({ choices: [] }));
  });
  assert.equal(result.model, "source_headlines");
  assert.match(result.body, /library expands hours/);
});
test("missing keys and no-news days make no paid AI request", async () => {
  let calls = 0;
  const never = async () => { calls++; return ok(); };
  const missing = await generateBriefBody({ ...input, lovableKey: undefined, openAIKey: undefined }, never);
  const empty = await generateBriefBody({ ...input, headlines: [] }, never);
  assert.equal(calls, 0);
  assert.equal(missing.error, "no_provider_configured");
  assert.equal(empty.error, null);
  assert.match(empty.body, /No new local headlines have been selected/);
});
