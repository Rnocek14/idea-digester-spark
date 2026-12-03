import { useState } from "react";
import { ArrowRight, CalendarDays, Coffee, Heart, MapPin, Newspaper, Search, Store, X } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { useCityConfig } from "@/hooks/useCityConfig";
import { findDestinations, localDestinations, localSearchPath, matchesLocalQuery, townDateLabel } from "@/lib/localDiscovery";
import { discoveryPath } from "@/lib/eventGuide";
import lakePhoto from "@/assets/lake-geneva-hero.jpg";

const icons = { events: CalendarDays, food: Coffee, places: Store, community: Heart } as const;
type SearchStory = { id: string; title: string; category?: string | null; geo_label?: string | null; event_date?: string | null | undefined };

export default function LocalDiscovery({ stories = [] }: { stories?: SearchStory[] }) {
  const city = useCityConfig();
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;
  const destinations = localDestinations(city.id);
  const primary = destinations.filter(item => ["events", "food", "places", "community"].includes(item.key));
  const quick = destinations.filter(item => ["weekend", "music", "jobs", "alerts", "deals", "guides"].includes(item.key));
  const results = findDestinations(city.id, query);
  const matchingStories = searching ? stories.filter(s => s.title && matchesLocalQuery(query, [s.title, s.category, s.geo_label])).slice(0, 6) : [];
  const lakeEdition = city.id === "default";

  return (
    <section id="discover" aria-labelledby="discover-title" className="mx-auto max-w-6xl px-4 sm:px-6 pb-6">
      <div className="overflow-hidden rounded-2xl border border-[#ded9cb] bg-[#fffdf8]">
        <div className="px-4 pb-4 pt-5 sm:px-7 sm:pt-7">
          <div className="flex items-start justify-between gap-3 sm:gap-6">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#5c685f] sm:text-sm">
                <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />{city.city_name}
                <span className="hidden sm:inline">· {townDateLabel(city.timezone)}</span>
              </p>
              <h1 id="discover-title" className="mt-2 font-display text-[29px] font-bold leading-[1.12] tracking-tight text-[#273e39] sm:text-5xl">
                Around town.
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#505a52] sm:max-w-lg sm:text-base">
                What's happening, where to go, and the people who make this place home.
              </p>
              <p className="mt-2 text-xs text-[#5c685f] sm:hidden">{townDateLabel(city.timezone)}</p>
            </div>
            {lakeEdition && (
              <Link to="/guides/lake-geneva-shore-path" aria-label="Explore the Shore Path guide" className="group relative block h-[108px] w-[88px] shrink-0 overflow-hidden rounded-lg border border-[#ded9cb] sm:h-40 sm:w-64">
                <img src={lakePhoto} alt="" width="1920" height="1080" className="h-full w-full object-cover object-[43%_55%] transition-transform duration-300 motion-safe:group-hover:scale-[1.03]" />
                <span className="absolute inset-x-0 bottom-0 bg-[#263d39]/90 px-2 py-1.5 text-center text-[10px] font-medium text-white sm:text-xs">Explore the lake</span>
              </Link>
            )}
          </div>
          <label className="mt-4 block">
            <span className="sr-only">Find local information</span>
            <span className="flex min-h-12 items-center gap-3 rounded-lg border border-[#d6d1c5] bg-white px-3 focus-within:border-[#526d60] focus-within:ring-2 focus-within:ring-[#d7e1d6]">
              <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-[#627066]" />
              <input type="search" value={query} onChange={event => setQuery(event.target.value)} maxLength={100}
                placeholder="Find something local…"
                className="min-h-12 min-w-0 flex-1 bg-transparent text-base text-[#273e39] outline-none placeholder:text-[#69736c] [&::-webkit-search-cancel-button]:hidden" />
              {searching && <button type="button" aria-label="Clear local search" onClick={() => setQuery("")}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[#526d60] hover:bg-[#edf1eb]"><X className="h-4 w-4" /></button>}
            </span>
          </label>
          {searching ? (
            <div className="mt-4 space-y-4" aria-label="Local search results">
              {results.length > 0 && <div>
                <h2 className="mb-2 text-xs font-semibold text-[#5c685f]">Local topics</h2>
                <ul className="divide-y divide-[#e6e2d8]">
                  {results.map(item => <li key={item.key}><Link to={item.to} className="flex min-h-12 items-center justify-between gap-3 py-2 text-sm font-semibold text-[#273e39] hover:underline">
                    <span>{item.label}<span className="block text-xs font-normal text-[#5c685f]">{item.description}</span></span><ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#627066]" />
                  </Link></li>)}
                </ul>
              </div>}
              {matchingStories.length > 0 && <div>
                <h2 className="mb-2 text-xs font-semibold text-[#5c685f]">From the local briefing</h2>
                <ul className="divide-y divide-[#e6e2d8]">
                  {matchingStories.map(story => <li key={story.id}><Link to={discoveryPath(story)} className="block py-3 text-sm font-medium text-[#273e39] hover:underline">{story.title}</Link></li>)}
                </ul>
              </div>}
              <div className="grid gap-2 sm:grid-cols-2">
                <Link to={localSearchPath("/directory", query)} className="flex min-h-12 items-center justify-between gap-2 rounded-lg border border-[#ded9cb] bg-white p-3 text-sm font-medium hover:bg-[#f4f2e9]"><span className="min-w-0 break-words">Search local businesses for “{query}”</span><ArrowRight className="h-4 w-4 shrink-0" /></Link>
                <Link to={localSearchPath("/events", query)} className="flex min-h-12 items-center justify-between gap-2 rounded-lg border border-[#ded9cb] bg-white p-3 text-sm font-medium hover:bg-[#f4f2e9]"><span className="min-w-0 break-words">Search events for “{query}”</span><ArrowRight className="h-4 w-4 shrink-0" /></Link>
              </div>
              {!results.length && !matchingStories.length && <p role="status" className="text-sm text-[#5c685f]">No matching topics or briefing headlines. Try the business directory or calendar above.</p>}
            </div>
          ) : (
            <>
              <Link to="/today" className="mt-4 flex min-h-12 items-center gap-2.5 rounded-lg bg-[#e9eee6] px-3 py-2.5 text-[#273e39] hover:bg-[#dfe8dd]">
                <Newspaper aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Today around town</span><span className="block text-xs text-[#4d6155]">Your daily briefing, weather & local conditions</span></span>
                <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0"/>
              </Link>
              <h2 className="mt-5 text-xs font-semibold uppercase tracking-wider text-[#68736a]">Find your way around</h2>
              <div className="mt-2 grid grid-cols-2 gap-x-2.5 gap-y-2 sm:grid-cols-4">
                {primary.map(item => {
                  const Icon = icons[item.key as keyof typeof icons] || MapPin;
                  return <Link key={item.key} to={item.to} className="group flex min-w-0 items-start gap-2 rounded-lg border border-[#e3ded2] bg-white px-2.5 py-3 hover:border-[#82958a] hover:bg-[#f8f8f1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#526d60] sm:gap-3 sm:p-4">
                    <Icon aria-hidden="true" className="mt-0.5 h-[19px] w-[19px] shrink-0 text-[#526d60]" />
                    <span className="min-w-0"><span className="block text-[13px] font-semibold leading-snug text-[#273e39] sm:text-sm">{item.label}</span>
                      <span className="mt-1 block text-xs leading-snug text-[#59655b]">{item.description}</span></span>
                  </Link>;
                })}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-0" aria-label="More local discoveries">
                {quick.map(item => <Link key={item.key} to={item.to} className="inline-flex min-h-10 items-center text-xs font-semibold text-[#405c4d] underline decoration-[#c2d0c3] underline-offset-4 hover:decoration-[#405c4d] sm:text-sm">{item.label}</Link>)}
              </div>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[#e3ded2] bg-[#f3efe5] px-4 py-2 sm:px-7">
          <p className="text-xs leading-relaxed text-[#575b50] sm:text-sm">Made for the people who call {city.city_name} home.</p>
          <Link to="/submit" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#405c4d] hover:underline">Share something local <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </div>
    </section>
  );
}
