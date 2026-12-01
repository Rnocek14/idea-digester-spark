import { dedupeEvents } from "@/lib/eventDedupe";
import { useCityConfig } from "@/hooks/useCityConfig";
import { addCalendarDays, briefDate, isPublishableLocalEvent, weekendBounds } from "@/lib/briefEditorial";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@/lib/router-compat";
import { CalendarDays, Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import PageShell from "@/components/PageShell";
import { PageMeta } from "@/components/PageMeta";
import { Button } from "@/components/ui/button";
import {
  EVENT_CATEGORIES,
  categoryEmoji,
  downloadIcs,
  extractVenue,
  formatEventTime,
  formatFullDate,
  friendlyDayLabel,
  getShortTitle,
  localDateStr,
  type EventRow,
} from "@/lib/eventUtils";

type GeoFilter = "all" | "lake_geneva" | "walworth";

export default function Events() {
  const [category, setCategory] = useState<string>("all");
  const [when,setWhen]=useState<"all"|"today"|"weekend"|"week">("all");
  const [geo, setGeo] = useState<GeoFilter>("all");

  const { id: cityId } = useCityConfig();
  const todayStr = briefDate(cityId);
  const { data: events = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["events-page", cityId, todayStr],
    queryFn: async () => {
      const horizonStr = addCalendarDays(todayStr, 60);
      const { data, error } = await supabase.from("content_queue").select(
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
        .limit(500);

      if (error) throw error;
      return dedupeEvents(((data || []) as EventRow[]).filter((event) => isPublishableLocalEvent(event, cityId)));
    },
    staleTime: 5 * 60 * 1000,
  });

  const filtered = useMemo(() => {
    const seen = new Set<string>();
    return events.filter((e) => {
      if (!e.event_date) return false;
      const {friday,sunday}=weekendBounds(todayStr);
      if(when==="today"&&e.event_date!==todayStr)return false;
      if(when==="weekend"&&(e.event_date<friday||e.event_date>sunday))return false;
      if(when==="week"&&e.event_date>addCalendarDays(todayStr,7))return false;
      if (seen.has(e.id)) return false;
      seen.add(e.id);
      if (category !== "all" && (e.category || "").toLowerCase() !== category) return false;
      if (geo === "lake_geneva" && e.geo_tier !== 1) return false;
      if (geo === "walworth" && e.geo_tier !== 2) return false;
      return true;
    });
  }, [events, category, geo, when, todayStr]);

  const grouped = useMemo(() => {
    const map = new Map<string, EventRow[]>();
    for (const e of filtered) {
      const key = e.event_date as string;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(e);
    }
    return Array.from(map.entries()); // already sorted by query
  }, [filtered]);

  return (
    <PageShell>
      <PageMeta
        title="Lake Geneva Events Calendar — What's Coming Up"
        description="Music, festivals, family, civic, and community events around Lake Geneva, Williams Bay, Fontana, and Walworth County."
        path="/events"
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6">
        {/* Header */}
        <header className="mb-6">
          <div className="flex items-center gap-2 mb-1">
            <CalendarDays className="h-5 w-5 text-primary" />
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-slate-500">
              Lake Geneva Events
            </p>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl tracking-tight text-slate-900">
            What's coming up on the lake
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Live music, festivals, family days, civic meetings, and community happenings —
            in Lake Geneva, Williams Bay, Fontana, and around Walworth County.
          </p>
        </header>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-y border-slate-200 py-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="When">
            {([{value:"all",label:"All dates"},{value:"today",label:"Today"},{value:"weekend",label:"This weekend"},{value:"week",label:"Next 7 days"}] as const).map(option=>(
              <button key={option.value} type="button" aria-pressed={when===option.value} onClick={()=>setWhen(option.value)}
                className={`min-h-10 rounded-md border px-3 text-sm ${when===option.value?"border-slate-900 bg-slate-900 text-white":"border-slate-200 bg-white text-slate-700 hover:border-slate-500"}`}>{option.label}</button>
            ))}
          </div>
          <Link to="/submit?kind=event" className="text-sm font-medium text-blue-700 hover:underline">Add your event →</Link>
        </div>
        {/* Filters */}
        <div className="mb-6 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {EVENT_CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setCategory(c.value)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-colors min-h-[32px] ${
                  category === c.value
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {([
              { v: "all", l: "All locations" },
              { v: "lake_geneva", l: "Lake Geneva" },
              { v: "walworth", l: "Walworth County" },
            ] as { v: GeoFilter; l: string }[]).map((g) => (
              <button
                key={g.v}
                type="button"
                onClick={() => setGeo(g.v)}
                className={`text-[11px] px-2.5 py-1 rounded-full border transition-colors ${
                  geo === g.v
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
                }`}
              >
                {g.l}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        {isLoading ? (
          <div className="py-16 text-center text-slate-500 text-sm">Loading events…</div>
        ) : isError ? (
          <div role="status" className="py-12 text-center">
            <p className="text-slate-900 font-medium">We couldn't load the calendar.</p>
            <button type="button" onClick={() => void refetch()} className="mt-3 min-h-10 rounded-md border border-slate-300 px-4 text-sm">Try again</button>
          </div>
        ) : grouped.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-slate-900 font-medium">No events match those filters.</p>
            <p className="text-slate-500 text-sm mt-1">
              Try a different date, category or location.
            </p>
            <button type="button" className="mt-3 min-h-10 rounded-md border border-slate-300 px-4 text-sm" onClick={()=>{setWhen("all");setCategory("all");setGeo("all");}}>Clear filters</button>
          </div>
        ) : (
          <div className="space-y-8">
            {grouped.map(([date, items]) => (
              <section key={date}>
                <div className="sticky top-[120px] z-10 bg-stone-50/95 backdrop-blur-xs py-2 mb-2 border-b border-slate-200">
                  <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-slate-500">
                    {friendlyDayLabel(date)}
                  </p>
                  <h2 className="text-base font-semibold text-slate-900">
                    {formatFullDate(date)}
                  </h2>
                </div>
                <ul className="space-y-2">
                  {items.map((e) => {
                    const time = formatEventTime(e.event_time);
                    const venue = extractVenue(e);
                    const title = getShortTitle(e);
                    return (
                      <li
                        key={e.id}
                        className="rounded-md bg-white p-3 ring-1 ring-slate-200 hover:ring-slate-300 transition-shadow"
                      >
                        <div className="flex gap-3 items-start">
                          <span className="text-lg shrink-0 leading-tight">
                            {categoryEmoji(e.category)}
                          </span>
                          <div className="flex-1 min-w-0">
                            <Link
                              to={`/events/${e.id}`}
                              className="block text-sm font-medium text-slate-900 hover:text-blue-700 leading-snug"
                            >
                              {title}
                            </Link>
                            <p className="mt-1 text-[12px] text-slate-600 flex items-center gap-1.5 flex-wrap">
                              {time && (
                                <span className="font-mono tabular-nums">{time}</span>
                              )}
                              {time && venue && <span className="opacity-40">·</span>}
                              {venue && <span>{venue}</span>}
                              {e.geo_label && (
                                <>
                                  <span className="opacity-40">·</span>
                                  <span className="text-slate-500">{e.geo_label}</span>
                                </>
                              )}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-[11px] text-slate-600 hover:text-slate-900 shrink-0"
                            onClick={() => downloadIcs(e)}
                            aria-label="Add to calendar"
                          >
                            <Download className="h-3.5 w-3.5 mr-1" />
                            Add
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}