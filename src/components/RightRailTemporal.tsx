import { dedupeEvents } from "@/lib/eventDedupe";
import { useCityConfig } from "@/hooks/useCityConfig";
import { addCalendarDays, briefDate, isPublishableLocalEvent, planBucket, weekendBounds } from "@/lib/briefEditorial";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import {
  categoryEmoji,
  extractVenue,
  formatEventTime,
  getShortTitle,
  localDateStr,
  type EventRow,
} from "@/lib/eventUtils";

/**
 * Right-rail temporal flow: Tonight → This Weekend → Next Week.
 * Compact headline-only list (no images, no filter chips, no hero) —
 * pairs with EditorialLaterRail ("Worth a look") shown directly below.
 */
export default function RightRailTemporal({ fallback = null }: { fallback?: React.ReactNode | undefined }) {
  const { id: cityId } = useCityConfig();
  const todayStr = briefDate(cityId);
  const { data: events = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["right-rail-temporal", cityId, todayStr],
    queryFn: async () => {
      const horizonStr = addCalendarDays(todayStr, 14);

      const { data, error } = await supabase
        .from("content_queue")
        .select(
          "id, title, summary, category, event_date, event_time, performer, original_url, image_url, geo_tier, geo_label, metadata, content, source:sources(name)",
        )
        .eq("city_id", cityId)
        .gte("geo_tier", 1)
        .lte("geo_tier", 2)
        .in("status", ["auto_published", "published"])
        .in("safety_level", ["safe", "soft_sensitive"])
        .gte("event_date", todayStr)
        .lte("event_date", horizonStr)
        .order("event_date", { ascending: true })
        .order("event_time", { ascending: true, nullsFirst: false })
        .limit(100);
      if (error) throw error;
      return dedupeEvents(((data || []) as EventRow[]).filter((event) => isPublishableLocalEvent(event, cityId)));
    },
    staleTime: 5 * 60 * 1000,
  });

  /**
   * Nothing dated inside the 14-day window is common in shoulder season (and
   * whenever an event source goes quiet). Rather than rendering nothing, fall
   * back to the next events on the calendar however far out they sit.
   */
  const { data: upcoming = [], isLoading: fallbackLoading, isError: fallbackError, refetch: refetchFallback } = useQuery({
    queryKey: ["right-rail-upcoming-fallback", cityId, todayStr],
    enabled: !isLoading && !isError && events.length === 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("content_queue")
        .select(
          "id, title, summary, category, event_date, event_time, performer, original_url, image_url, geo_tier, geo_label, metadata, content, source:sources(name)",
        )
        .eq("city_id", cityId)
        .gte("geo_tier", 1)
        .lte("geo_tier", 2)
        .in("status", ["auto_published", "published"])
        .in("safety_level", ["safe", "soft_sensitive"])
        .gte("event_date", todayStr)
        .order("event_date", { ascending: true })
        .order("event_time", { ascending: true, nullsFirst: false })
        .limit(30);
      if (error) throw error;
      return dedupeEvents(((data || []) as EventRow[]).filter((event) => isPublishableLocalEvent(event, cityId)));
    },
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading || (events.length === 0 && fallbackLoading)) {
    return <p className="text-xs text-slate-500">Checking upcoming plans…</p>;
  }
  if (isError || (events.length === 0 && fallbackError)) {
    return (
      <div role="status" className="space-y-1 text-xs text-slate-600">
        <p>Upcoming plans are temporarily unavailable.</p>
        <button type="button" onClick={() => void (isError ? refetch() : refetchFallback())} className="min-h-9 underline">Try again</button>
      </div>
    );
  }

  const { friday, sunday } = weekendBounds(todayStr);
  const horizonWeekStr = addCalendarDays(todayStr, 7);
  const displayDate = (date: string) => new Date(date + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  const sections: { key: string; label: string; hint: string; items: EventRow[] }[] = [
    { key: "today", label: "Today", hint: "Around town", items: [] },
    { key: "this_week", label: "This Week", hint: "Before the weekend", items: [] },
    { key: "weekend", label: "This Weekend", hint: displayDate(friday) + " – " + displayDate(sunday), items: [] },
    { key: "next_week", label: "Next Week", hint: "Plan ahead", items: [] },
    { key: "later", label: "Coming Up", hint: "Further ahead", items: [] },
  ];
  for (const event of events) {
    if (!event.event_date) continue;
    const key = planBucket(event.event_date, todayStr);
    const section = sections.find((candidate) => candidate.key === key);
    if (section && section.items.length < 4) section.items.push(event);
  }
  for (let i = sections.length - 1; i >= 0; i--) {
    if (!sections[i]!.items.length) sections.splice(i, 1);
  }

  if (sections.length === 0 && upcoming.length > 0) {
    sections.push({
      key: "coming_up",
      label: "Coming Up",
      hint: "Next on the calendar",
      items: upcoming.slice(0, 5),
    });
  }

  if (sections.length === 0) return fallback ? <>{fallback}</> : (
    <div className="space-y-2 text-xs text-slate-600">
      <p>No upcoming plans are listed yet.</p>
      <Link to="/submit" className="block text-blue-600 hover:underline">Tell us about an event →</Link>
      <Link to="/events" className="block text-blue-600 hover:underline">Browse the calendar →</Link>
    </div>
  );

  return (
    <div className="space-y-5">
      <Link to="/events" className="flex items-center justify-between min-h-11 rounded-md border border-slate-200 bg-stone-50 px-3 text-sm font-semibold text-slate-900 hover:bg-white">What’s On <span className="text-xs text-blue-700">Explore →</span></Link>
      {sections.map((s) => (
        <section key={s.key}>
          <div className="flex items-baseline justify-between mb-2 pb-1.5 border-b border-slate-200">
            <h3 className="text-[10px] font-mono uppercase tracking-[0.18em] text-slate-900 font-semibold">
              {s.label}
            </h3>
            <span className="text-[10px] font-mono text-slate-500 uppercase">{s.hint}</span>
          </div>
          <ul className="space-y-2">
            {s.items.map((e) => {
              const time = formatEventTime(e.event_time);
              const venue = extractVenue(e);
              const title = getShortTitle(e);
              let dayLabel = "";
              if (e.event_date && s.key !== "today") {
                const [y, m, d] = e.event_date.split("-").map(Number);
                // A weekday name only reads as "soon". Anything further out than
                // a week gets a calendar date instead.
                const far = s.key === "coming_up" || s.key === "later" || e.event_date > horizonWeekStr;
                dayLabel = new Date(y!, (m || 1) - 1, d || 1).toLocaleDateString(
                  [],
                  far ? { month: "short", day: "numeric" } : { weekday: "short" },
                );
              }
              return (
                <li key={e.id}>
                  <Link
                    to={`/events/${e.id}`}
                    className="group flex gap-2 items-start hover:bg-slate-50 -mx-2 px-2 py-1 rounded-sm transition-colors"
                  >
                    <span className="mt-0.5 text-sm leading-none">
                      {categoryEmoji(e.category)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p
                        className="text-sm text-slate-900 leading-snug line-clamp-2 group-hover:text-blue-700 transition-colors"
                        style={{ fontFamily: "'Playfair Display', serif" }}
                      >
                        {title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                        {dayLabel && <span className="font-medium">{dayLabel}</span>}
                        {dayLabel && (time || venue) && <span className="opacity-50"> · </span>}
                        {time && <span className="font-mono">{time}</span>}
                        {time && venue && <span className="opacity-50"> · </span>}
                        {venue && <span>{venue}</span>}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <Link
        to="/events"
        className="block text-[11px] font-mono uppercase tracking-wider text-blue-600 hover:underline"
      >
        All events →
      </Link>
    </div>
  );
}