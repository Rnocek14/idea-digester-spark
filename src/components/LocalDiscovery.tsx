import { useState } from "react";
import { ArrowRight, CalendarDays, Coffee, Heart, MapPin, Newspaper, Plus, Search, Store, Briefcase, X } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { useCityConfig } from "@/hooks/useCityConfig";
import { findDestinations, localDestinations, localSearchPath, matchesLocalQuery } from "@/lib/localDiscovery";
import { storyPath } from "@/lib/slug";

const icons = { today: Newspaper, events: CalendarDays, food: Coffee, places: Store, community: Heart, jobs: Briefcase } as const;
type SearchStory = { id: string; title: string; category?: string | null; geo_label?: string | null };

export default function LocalDiscovery({ stories = [] }: { stories?: SearchStory[] }) {
  const city = useCityConfig();
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;
  const destinations = localDestinations(city.id);
  const primary = destinations.slice(0, 6);
  const quick = destinations.filter(item => ["weekend", "music", "alerts", "guides", "deals", "homes"].includes(item.key));
  const results = findDestinations(city.id, query);
  const matchingStories = searching ? stories.filter(s => s.title && matchesLocalQuery(query, [s.title, s.category, s.geo_label])).slice(0, 6) : [];

  return (
    <section id="discover" aria-labelledby="discover-title" className="mx-auto max-w-6xl px-4 sm:px-6 pb-5">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-7">
        <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
          <MapPin aria-hidden="true" className="h-4 w-4" /> {city.city_name}
        </div>
        <h1 id="discover-title" className="mt-2 font-display text-2xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-4xl">
          Your town, all in one place.
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Find out what’s happening, discover local places and be part of your community.
        </p>
        <label className="mt-5 block">
          <span className="sr-only">Find local information</span>
          <span className="flex min-h-12 items-center gap-3 rounded-lg border border-slate-300 bg-slate-50 px-3 focus-within:border-slate-500 focus-within:ring-2 focus-within:ring-slate-200">
            <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-slate-500" />
            <input type="search" value={query} onChange={event => setQuery(event.target.value)} maxLength={100}
              placeholder="Find events, places, local news…"
              className="min-h-12 min-w-0 flex-1 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-500 [&::-webkit-search-cancel-button]:hidden" />
            {searching && <button type="button" aria-label="Clear local search" onClick={() => setQuery("")}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-slate-600 hover:bg-slate-200"><X className="h-4 w-4" /></button>}
          </span>
        </label>
        {searching ? (
          <div className="mt-4 space-y-4">
            {results.length > 0 && <div>
              <h2 className="mb-2 text-xs font-semibold text-slate-500">Local topics</h2>
              <ul className="divide-y divide-slate-100">
                {results.map(item => <li key={item.key}><Link to={item.to} className="flex min-h-12 items-center justify-between gap-3 py-2 text-sm font-medium text-slate-900 hover:text-blue-700">
                  <span>{item.label}<span className="block text-xs font-normal text-slate-600">{item.description}</span></span><ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400" />
                </Link></li>)}
              </ul>
            </div>}
            {matchingStories.length > 0 && <div>
              <h2 className="mb-2 text-xs font-semibold text-slate-500">From the local briefing</h2>
              <ul className="divide-y divide-slate-100">
                {matchingStories.map(story => <li key={story.id}><Link to={storyPath(story.id, story.title)} className="block py-3 text-sm font-medium text-slate-900 hover:underline">{story.title}</Link></li>)}
              </ul>
            </div>}
            <div className="grid gap-2 sm:grid-cols-2">
              <Link to={localSearchPath("/directory", query)} className="flex min-h-12 items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-sm font-medium hover:bg-slate-50"><span className="min-w-0 break-words">Search local businesses for “{query}”</span><ArrowRight className="h-4 w-4 shrink-0" /></Link>
              <Link to={localSearchPath("/events", query)} className="flex min-h-12 items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-sm font-medium hover:bg-slate-50"><span className="min-w-0 break-words">Search events for “{query}”</span><ArrowRight className="h-4 w-4 shrink-0" /></Link>
            </div>
            {!results.length && !matchingStories.length && <p role="status" className="text-sm text-slate-600">No matching topics or briefing headlines. Try searching the business directory or event calendar above.</p>}
          </div>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {primary.map(item => {
                const Icon = icons[item.key as keyof typeof icons] || MapPin;
                return <Link key={item.key} to={item.to} className="group flex min-w-0 items-start gap-2.5 rounded-lg border border-slate-200 px-3 py-3 hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:gap-3 sm:p-4">
                  <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[hsl(var(--lake-navy))]" />
                  <span className="min-w-0"><span className="block text-sm font-semibold leading-snug text-slate-900 sm:text-base">{item.label}</span>
                    <span className="mt-1 block text-xs leading-relaxed text-slate-600">{item.description}</span></span>
                </Link>;
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-2" aria-label="More local discoveries">
              {quick.map(item => <Link key={item.key} to={item.to} className="inline-flex min-h-10 items-center rounded-full border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:border-slate-400 hover:bg-slate-50">{item.label}</Link>)}
            </div>
          </>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <div>
            <p className="text-sm font-semibold text-slate-900">This is your community, too.</p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">Share an event, a business update or a good local story.</p>
          </div>
          <Link to="/submit" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-700"><Plus className="h-4 w-4" />Share something</Link>
        </div>
      </div>
    </section>
  );
}
