/**
 * A conservative, Lake Geneva-specific editorial guard for the public brief.
 * Ingestion remains the authority; this catches obvious false-local rows already
 * in the queue while the upstream classifier is repaired. It is not a fact check.
 */
const LOCAL = /\b(lake geneva|geneva lake|williams bay|fontana|walworth(?: county)?|delavan|elkhorn|east troy|whitewater|darien|lake como|pier 290|yerkes|riviera|grand geneva)\b/i;
const OUTSIDE = /\b(milwaukee|kenosha|racine|madison|janesville|beloit|waukesha|green bay|mcts|chicago|rockford)\b/i;
const ROUNDUP = /\bobituaries for\b|^top stories for\b/i;
const REGIONAL_SOURCE = /\b(fox6|tmj4|wisconsin public radio|wisconsin examiner)\b/i;

export function isLakeGenevaEditorialItem(
  title: string,
  sourceName = "",
  summary = "",
): boolean {
  if (!title.trim() || ROUNDUP.test(title)) return false;
  // A genuinely local headline may legitimately mention another city (sports,
  // a local resident, a road connecting communities). Preserve that reporting.
  if (LOCAL.test(title)) return true;
  if (OUTSIDE.test(title)) return false;
  // A regional publisher's edition name isn't proof that every article is local.
  if (REGIONAL_SOURCE.test(sourceName)) return LOCAL.test(summary);
  return true;
}

export function briefDate(cityId: string, now = new Date()): string {
  if (cityId !== "default") {
    return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
  }
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return [get("year"), get("month"), get("day")].join("-");
}

export function addCalendarDays(date: string, offset: number): string {
  const value = new Date(date + "T00:00:00Z");
  value.setUTCDate(value.getUTCDate() + offset);
  return value.toISOString().slice(0, 10);
}

export function calendarWeekday(date: string): number {
  return new Date(date + "T00:00:00Z").getUTCDay();
}

export function weekendBounds(today: string) {
  const day = calendarWeekday(today);
  const fridayOffset = day === 0 ? -2 : day === 6 ? -1 : 5 - day;
  const friday = addCalendarDays(today, fridayOffset);
  return { friday, sunday: addCalendarDays(friday, 2) };
}

export type PlanBucket = "today" | "this_week" | "weekend" | "next_week" | "later";
export function planBucket(date: string, today: string): PlanBucket | null {
  if (date < today) return null;
  if (date === today) return "today";
  const { friday, sunday } = weekendBounds(today);
  if (date < friday) return "this_week";
  if (date <= sunday) return "weekend";
  if (date <= addCalendarDays(sunday, 7)) return "next_week";
  return "later";
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const EXPLICIT_DATE = /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d{2})\s*$/i;

/** A conflicting explicit date needs editorial review, not a calendar listing. */
export function isPublishableLocalEvent(
  event: { title: string; event_date: string | null; metadata?: unknown },
  cityId: string,
): boolean {
  if (!event.event_date || /^\s*(?:cancelled|canceled)\s*[:–—-]/i.test(event.title)) return false;
  const metadata = event.metadata && typeof event.metadata === "object" && !Array.isArray(event.metadata)
    ? event.metadata as Record<string, unknown> : {};
  const localVenue = ["venue", "location"].some(key => typeof metadata[key] === "string" && LOCAL.test(metadata[key] as string));
  if (cityId === "default" && !localVenue && !isLakeGenevaEditorialItem(event.title)) return false;
  const match = EXPLICIT_DATE.exec(event.title);
  if (!match) return true;
  const month = MONTHS.indexOf(match[1]!.toLowerCase()) + 1;
  const statedDate = [match[3]!, String(month).padStart(2, "0"), String(Number(match[2])).padStart(2, "0")].join("-");
  return statedDate === event.event_date;
}

export type IncidentListingState = "checking" | "unavailable" | "active" | "monitoring" | "none";
export function incidentListingState(
  incidents: ReadonlyArray<{ status: string }> | undefined,
  failed: boolean,
  checkedAt: number,
  now = Date.now(),
): IncidentListingState {
  // Never mistake an error or a stale cache for an absence of incidents.
  if (failed || (checkedAt > 0 && now - checkedAt > 120_000)) return "unavailable";
  if (!incidents || checkedAt === 0) return "checking";
  if (incidents.some((item) => item.status === "active" || item.status === "developing")) return "active";
  if (incidents.length) return "monitoring";
  return "none";
}
