type Options = {
  system: string; sourceBlock: string;
  lovableKey?: string; openAIKey?: string; lovableModel: string; headlines: string[];
};
type Result = { body: string; model: string; error: string | null };
/** All provider failures (including quota, auth, malformed/empty response and
 * timeout) degrade to a factual title-only edition. Never log provider bodies. */
export async function generateBriefBody(options: Options, request: typeof fetch = fetch): Promise<Result> {
  const providers = [
    { name: "lovable", url: "https://ai.gateway.lovable.dev/v1/chat/completions", key: options.lovableKey, model: options.lovableModel },
    { name: "openai", url: "https://api.openai.com/v1/chat/completions", key: options.openAIKey, model: "gpt-4o-mini" },
  ];
  const errors: string[] = [];
  // A thin/empty set needs no paid generation and cannot justify invented news.
  if (options.headlines.length > 0) {
    for (const provider of providers) {
      if (!provider.key) continue;
      try {
        const response = await request(provider.url, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${provider.key}` },
          signal: AbortSignal.timeout(15000),
          body: JSON.stringify({ model: provider.model, temperature: 0.4,
            messages: [{ role: "system", content: options.system }, { role: "user", content: options.sourceBlock }] }),
        });
        if (!response.ok) { errors.push(`${provider.name}_http_${response.status}`); continue; }
        const json = await response.json();
        const body = typeof json?.choices?.[0]?.message?.content === "string" ? json.choices[0].message.content.trim() : "";
        if (!body) { errors.push(`${provider.name}_empty`); continue; }
        return { body, model: provider.model, error: null };
      } catch {
        errors.push(`${provider.name}_request_failed`);
      }
    }
  }
  const headlines = [...new Set(options.headlines.map(t => t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean))].slice(0, 3);
  return {
    body: headlines.length
      ? "Recent local headlines:\n\n" + headlines.map(t => "• " + t).join("\n")
      : "No new local headlines have been selected for this edition yet. Browse recent coverage and upcoming plans below.",
    model: "source_headlines",
    error: errors.join("; ") || (options.headlines.length ? "no_provider_configured" : null),
  };
}
