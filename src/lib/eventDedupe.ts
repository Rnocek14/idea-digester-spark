// Builds a comparable key for an event title so the same act listed twice
// (e.g. "Mike VanDyke @ PIER 290" and "Live Music: Mike VanDyke – November 19, 2026")
// collapses to one entry.
const MONTHS = "january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec";

export function eventTitleKey(title: string): string {
  let t = title.toLowerCase();
  t = t.replace(/\s+(?:at|@)\s+.+$/i, "");                 // "... @ Venue"
  t = t.replace(/^(?:live music|music|live|concert|show)\s*[:\-–—]\s*/i, "");
  t = t.replace(new RegExp(`\\s*[-–—,|]?\\s*(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day,?\\s*)?(?:${MONTHS})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s*\\d{4})?\\s*$`, "i"), "");
  t = t.replace(/\s*[-–—]\s*\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\s*$/, "");
  return t.replace(/[^a-z0-9]+/g, "");
}

export type DedupeEvent = {
  id: string; title: string; event_date: string | null; event_time?: string | null | undefined;
  original_url?: string | null | undefined; metadata?: unknown; summary?: string | null | undefined;
  image_url?: string | null | undefined; featured_in_later?: boolean | null | undefined;
  source?: { name?: string | null | undefined } | null | undefined;
};
function meta(event: DedupeEvent): Record<string, unknown> {
  return event.metadata && typeof event.metadata === "object" && !Array.isArray(event.metadata) ? event.metadata as Record<string, unknown> : {};
}
export function canonicalVenue(event: DedupeEvent): string {
  const metadata = meta(event);
  const explicit = [metadata["venue"], metadata["location"]].find(v => typeof v === "string" && v.trim()) as string | undefined;
  const suffix = event.title.match(/\s+(?:at|@)\s+(.+?)(?:\s+[-–—]\s+|$)/i)?.[1];
  const sourceName = event.source?.name || String(metadata["source_name"] || "");
  let organizer = "";
  // Narrow organizer rule: both the known venue's feed name and actual
  // organizer hostname must agree. A regional tourism feed is not a venue.
  try {
    const host = new URL(event.original_url || "").hostname.replace(/^www\./, "");
    if (host === "pier290.com" && /\bpier 290\b/i.test(sourceName)) organizer = "PIER 290";
  } catch { /* no valid URL */ }
  return (explicit || suffix || organizer || "").toLowerCase().replace(/\s+venue events$/, "").replace(/[^a-z0-9]+/g, "");
}
export function startTimeKey(value?: string | null): string {
  if (!value) return "";
  const m = value.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?(?=\s*(?:[-–—]|to\b|$))/i);
  if (!m) return "";
  let h = Number(m[1]); const minutes = Number(m[2] || 0); const period = m[3]?.toLowerCase();
  if (minutes > 59 || h > 23 || (period && (h < 1 || h > 12))) return "";
  if (period) h = h % 12 + (period === "pm" ? 12 : 0);
  else if (!m[2]) return ""; // bare hour is not a known time
  return String(h).padStart(2,"0") + ":" + String(minutes).padStart(2,"0");
}
function quality(e: DedupeEvent): number {
  const detailedUrl = /\/event\//i.test(e.original_url || "");
  return (e.featured_in_later ? 100 : 0) + (startTimeKey(e.event_time) ? 10 : 0) +
    (detailedUrl ? 4 : 0) + (e.summary ? 2 : 0) + (e.image_url ? 1 : 0);
}
/** Collapse only date + title + credible venue matches, and never merge two
 * known distinct start times. Preserve unrelated acts at the same venue. */
export function dedupeEvents<T extends DedupeEvent>(events: readonly T[]): T[] {
  const unique = [...new Map(events.map(e => [e.id, e])).values()];
  const groups = new Map<string,T[]>();
  for (const event of unique) {
    const venue = canonicalVenue(event), title = eventTitleKey(event.title);
    if (!venue || !title || !event.event_date) continue;
    const key = [event.event_date, venue, title].join("|");
    const group = groups.get(key) || []; group.push(event); groups.set(key,group);
  }
  const drop = new Set<string>();
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const sessions = new Map<string,T[]>(); const unknown: T[] = [];
    for (const item of group) {
      const time = startTimeKey(item.event_time);
      if (!time) { unknown.push(item); continue; }
      const session = sessions.get(time) || []; session.push(item); sessions.set(time,session);
    }
    if (sessions.size === 1) [...sessions.values()][0]!.push(...unknown);
    else if (unknown.length) sessions.set("",unknown);
    for (const session of sessions.values()) {
      const best = [...session].sort((a,b)=>quality(b)-quality(a))[0]!;
      for (const item of session) if (item.id !== best.id) drop.add(item.id);
    }
  }
  return unique.filter(e => !drop.has(e.id));
}
