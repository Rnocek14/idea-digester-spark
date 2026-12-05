import { questionForDate } from "./lakeQuestions";

export const CAMPAIGN_TARGETS = [
  { label: "Newsletter signup", path: "/#subscribe" },
  { label: "Know the Lake", path: "/#know-the-lake" },
  { label: "Events calendar", path: "/events" },
  { label: "Shore Path guide", path: "/guides/lake-geneva-shore-path" },
  { label: "Local Love", path: "/community/local-love" },
] as const;

export function validCampaign(value: string | null): string | null {
  return value && /^[a-z0-9][a-z0-9-]{0,47}$/.test(value) ? value : null;
}

export function campaignUrl(path: string, code: string): string {
  if (!CAMPAIGN_TARGETS.some(t => t.path === path) || !validCampaign(code)) {
    throw new Error("Choose a listed destination and short campaign code.");
  }
  const url = new URL(path, "https://lakegenevabrief.com");
  url.searchParams.set("campaign", code);
  return url.toString();
}

// First valid campaign within this browser tab; separate from referral rewards.
export function captureCampaign(): string | null {
  if (typeof window === "undefined" || window.navigator.doNotTrack === "1") return null;
  const incoming = validCampaign(new URLSearchParams(window.location.search).get("campaign"));
  try {
    const stored = validCampaign(window.sessionStorage.getItem("brief-campaign-v1"));
    if (stored) return stored;
    if (incoming) window.sessionStorage.setItem("brief-campaign-v1", incoming);
  } catch { /* private browsing */ }
  return incoming;
}

export function attributedSource(placement: string, code: string | null): string {
  return validCampaign(code) ? "campaign:" + code : placement;
}

export function growthDrafts(date: string) {
  const q = questionForDate(date);
  return [
    { id: "question", title: "Know the Lake", channel: "Facebook / X", copy: [
      "Know the Lake: " + q.prompt,
      q.options.map((o, i) => String.fromCharCode(65 + i) + ". " + o).join("\n"),
      "Try today's question: " + campaignUrl("/#know-the-lake", "social-question"),
    ].join("\n\n") },
    { id: "plans", title: "Make local plans", channel: "Facebook / Instagram caption", copy:
      "Making plans around Geneva Lake? Explore the local events calendar, then check the organizer's listing for current times and availability.\n\n" + campaignUrl("/events", "social-plans") },
    { id: "signup", title: "Invite a neighbor", channel: "Facebook / Instagram bio or story", copy:
      "Local stories, weekend plans and a little more of the place we call home. Lake Geneva Brief is free to read. Join the weekly email list here:\n" + campaignUrl("/#subscribe", "social-weekly") },
  ] as const;
}

export const DAILY_GROWTH_TASKS = [
  { id: "review", label: "Review today's local stories and upcoming plans", minutes: 10, path: "/dashboard/content" },
  { id: "community", label: "Review new reader submissions and acknowledge one if available", minutes: 5, path: "/dashboard/reader-feedback" },
  { id: "share", label: "Share one reviewed community or guide post", minutes: 5, path: "/dashboard/social-queue" },
  { id: "partner", label: "Personally contact one local partner; record a genuine lead", minutes: 10, path: "/dashboard/leads" },
  { id: "metrics", label: "Check audience growth and newsletter readiness", minutes: 5, path: "/dashboard/content-analytics" },
] as const;

export function campaignCounts(rows: readonly { source: string | null }[]) {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const source = row.source || "unattributed";
    counts.set(source, (counts.get(source) || 0) + 1);
  }
  return [...counts].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([source,count]) => ({source,count}));
}
export function completedTasks(raw: string | null): string[] {
  try {
    const value = JSON.parse(raw || "[]");
    return Array.isArray(value) ? [...new Set<string>(value.filter(x => DAILY_GROWTH_TASKS.some(t => t.id === x)))] : [];
  } catch { return []; }
}
