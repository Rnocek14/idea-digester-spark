import { placeTypeLabels } from "@/lib/placeCategories";
import { localSearchScore,rankLocalPlaces,placeSearchScore } from "@/lib/localSearchRanking";
import { localRecordPath } from "@/lib/localSharing";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { useCityConfig } from "@/hooks/useCityConfig";
import { useLocalPlaces } from "@/hooks/useLocalPlaces";
import { useDiscoveryEvents } from "@/hooks/useDiscoveryEvents";
import { findDestinations, localSearchPath, localSearchExamples, localEventSearchParams, localEventSearchPath, townDateLabel } from "@/lib/localDiscovery";
import { discoveryPath, eventGuide, eventPath } from "@/lib/eventGuide";
import TownPhoto from "@/components/TownPhoto";
import { matchesDiscovery,readDiscoveryFilters,eventSearchScore } from "@/lib/discoveryFilters";
import { townGreeting, townMastheadPhoto } from "@/lib/townAtmosphere";

type SearchStory = { id: string; title: string; category?: string | null; geo_label?: string | null; event_date?: string | null | undefined };

export default function LocalDiscovery({ stories = [], now }: { stories?: SearchStory[]; now: Date | null }) {
  const city = useCityConfig();
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => setReady(true), []);
  const searching = query.trim().length > 0;
  const showListings = query.trim().length >= 2;
  const places = useLocalPlaces(showListings);
  const events = useDiscoveryEvents();
  const results = findDestinations(city.id, query);
  const matchingStories = searching ? stories.filter(s=>!s.event_date&&s.title).map(story=>({story,score:localSearchScore(query,{title:story.title,context:[story.category,story.geo_label]})})).filter(x=>x.score>=0).sort((a,b)=>b.score-a.score).slice(0,6).map(x=>x.story) : [];
  const rankedPlaces = showListings ? rankLocalPlaces(query,places.data ?? []) : [];
  const matchedPlaces = rankedPlaces.slice(0,4);
  const eventParams = localEventSearchParams(query);
  const eventIntent = eventParams.has("when") || eventParams.has("category");
  const eventFilters = readDiscoveryFilters(eventParams);
  const allMatchedEvents = showListings ? (events.data ?? []).filter(e => matchesDiscovery(e,eventFilters,events.today)) : [];
  const matchedEvents = [...allMatchedEvents].sort((a,b)=>eventSearchScore(b,eventFilters.q)-eventSearchScore(a,eventFilters.q)||(a.event_date||"").localeCompare(b.event_date||"")).slice(0,4);
  const placeFirst = !eventIntent && !!rankedPlaces[0] && placeSearchScore(query,rankedPlaces[0])>=70;
  const eventFirst = eventIntent || (!placeFirst && matchedEvents.length>0);
  const photo = townMastheadPhoto(city.id);
  const greeting = now ? townGreeting(city.timezone, now) : "Welcome home";

  return (
    <section id="discover" aria-labelledby="discover-title" className="mx-auto max-w-[1500px] px-4 pb-2 sm:px-6 xl:px-8">
      <div className="overflow-hidden rounded-2xl border border-[#ded9cb] bg-[#fffdf8]">
        <div className="p-3 sm:px-6 sm:py-4">
          <div className={photo ? "grid grid-cols-[minmax(0,1fr)_112px] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.65fr)] sm:gap-6" : "block"}>
            <div className="min-w-0">
              {now && <p data-town-date className="text-xs font-medium leading-snug text-[#59655b] sm:text-sm">{townDateLabel(city.timezone, now)}</p>}
              <h1 id="discover-title" className="mt-1 font-display text-[23px] font-bold leading-[1.15] tracking-tight text-brief-ink sm:text-[36px] xl:text-[42px]">
                {greeting}, {city.city_name}.
              </h1>
              <p className="mt-1.5 text-sm leading-snug text-[#505a52] sm:text-base">
                Your town. Your neighbors. Your day.
              </p>
            </div>
            {photo && <TownPhoto key={photo.id} photo={photo} masthead />}
          </div>
          <form className="mt-3 block" role="search" onSubmit={e=>{e.preventDefault(); if(searching){resultRef.current?.focus();resultRef.current?.scrollIntoView({block:"nearest"});}}}>
            <span className="flex min-h-12 items-center gap-3 rounded-lg border border-[#d6d1c5] bg-white px-3 focus-within:border-brief-secondary focus-within:ring-2 focus-within:ring-brief-ring">
              <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-[#627066]" />
              <input type="search" aria-label="Find local information" data-ready={ready} disabled={!ready} value={query} onChange={event => setQuery(event.target.value)} maxLength={100}
                placeholder="Find something local…" aria-controls={searching?"local-search-results":undefined}
                className="min-h-12 min-w-0 flex-1 bg-transparent text-base text-brief-ink outline-none placeholder:text-[#69736c] [&::-webkit-search-cancel-button]:hidden" />
              {searching && <button type="button" aria-label="Clear local search" onClick={() => setQuery("")}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-brief-secondary hover:bg-brief-hover"><X className="h-4 w-4" /></button>}
              {searching && <button type="submit" className="min-h-11 shrink-0 rounded-md bg-brief-accent px-2.5 text-xs font-semibold text-white">Search</button>}
            </span>
          </form>
          <div role="group" aria-label="Try a local search" className="mt-1 flex items-center gap-1 overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <span className="mr-0.5 text-xs font-medium text-[#59655b]">Try:</span>
            {localSearchExamples(city.id).map(example => {
              const active = query.trim().toLowerCase() === example.toLowerCase();
              return <button key={example} type="button" disabled={!ready} aria-pressed={active}
                onClick={() => setQuery(active ? "" : example.toLowerCase())}
                className={"min-h-11 shrink-0 rounded-full border px-2 text-xs font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brief-secondary " + (active ? "border-brief-accent bg-brief-selected text-brief-ink" : "border-[#ded9cb] bg-white text-brief-accent hover:bg-brief-hover")}>
                {example}
              </button>;
            })}
          </div>
          {searching ? (
            <div id="local-search-results" ref={resultRef} tabIndex={-1} className="mt-4 space-y-4 outline-none" aria-label="Local search results">
              <p className="text-sm font-semibold text-brief-ink">Results for “{query.trim()}”</p>
              {(() => {
                const sections = {
                  topics: results.length > 0 && <div key="topics" data-search-group="topics">
                <h2 className="mb-2 text-xs font-semibold text-[#5c685f]">Local topics</h2>
                <ul className="divide-y divide-[#e6e2d8]">
                  {results.map(item => <li key={item.key}><Link to={item.to} className="flex min-h-12 items-center justify-between gap-3 py-2 text-sm font-semibold text-brief-ink hover:underline">
                    <span>{item.label}<span className="block text-xs font-normal text-[#5c685f]">{item.description}</span></span><ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#627066]" />
                  </Link></li>)}
                </ul>
              </div>,
                  places: matchedPlaces.length > 0 && <div key="places" data-search-group="places">
                <h2 className="mb-2 text-xs font-semibold text-[#5c685f]">Local places · {rankedPlaces.length} listed</h2>
                <ul className="divide-y divide-[#e6e2d8]">
                  {matchedPlaces.map(place => <li key={place.id}><Link to={localRecordPath("place",place.id)} className="flex min-h-12 items-center justify-between gap-3 py-2 text-sm font-semibold text-brief-ink hover:underline"><span className="min-w-0 break-words">{place.name}<span className="block text-xs font-normal text-[#5c685f]">{[placeTypeLabels(place.categories).slice(0,2).join(" · "),place.address||place.category].filter(Boolean).join(" · ")}</span></span><ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#627066]"/></Link></li>)}
                </ul>
              </div>,
                  events: matchedEvents.length > 0 && <div key="events" data-search-group="events">
                <h2 className="mb-2 text-xs font-semibold text-[#5c685f]">Upcoming events · {allMatchedEvents.length} listed</h2>
                <ul className="divide-y divide-[#e6e2d8]">
                  {matchedEvents.map(event => { const g=eventGuide(event); return <li key={event.id}><Link to={eventPath(event.id)} className="flex min-h-12 items-center justify-between gap-3 py-2 text-sm font-semibold text-brief-ink hover:underline"><span className="min-w-0">{g.title}<span className="block text-xs font-normal text-[#5c685f]">{[g.date,g.time||"Time not listed",g.venue].filter(Boolean).join(" · ")}</span></span><ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#627066]"/></Link></li>; })}
                </ul>
              </div>,
                  stories: matchingStories.length > 0 && <div key="stories" data-search-group="stories">
                <h2 className="mb-2 text-xs font-semibold text-[#5c685f]">From the local briefing</h2>
                <ul className="divide-y divide-[#e6e2d8]">
                  {matchingStories.map(story => <li key={story.id}><Link to={discoveryPath(story)} className="block py-3 text-sm font-medium text-brief-ink hover:underline">{story.title}</Link></li>)}
                </ul>
              </div>,
                };
                const order: (keyof typeof sections)[] = eventFirst ? ["events","places","topics","stories"] : placeFirst ? ["places","events","topics","stories"] : ["topics","places","events","stories"];
                return order.map(key=>sections[key]);
              })()}
              {eventIntent && !events.isPending && !events.isFetching && !events.isError && !matchedEvents.length && <p role="status" className="rounded-md bg-brief-selected p-3 text-sm text-brief-ink">No matching dated events in this calendar window. Try another date or search phrase.</p>}
              {/\b(?:near me|nearby|close to me)\b/i.test(query) && <p className="text-xs text-slate-600">Showing listings in the {city.city_name} edition, not distance from your location.</p>}
              <div className="grid gap-2 sm:grid-cols-2">
                {!eventIntent && <Link to={localSearchPath("/directory", query)} className="flex min-h-12 items-center justify-between gap-2 rounded-lg border border-[#ded9cb] bg-white p-3 text-sm font-medium hover:bg-[#f4f2e9]"><span className="min-w-0 break-words">Search local businesses for “{query}”</span><ArrowRight className="h-4 w-4 shrink-0" /></Link>}
                <Link to={localEventSearchPath(query)} className="flex min-h-12 items-center justify-between gap-2 rounded-lg border border-[#ded9cb] bg-white p-3 text-sm font-medium hover:bg-[#f4f2e9]"><span className="min-w-0 break-words">{allMatchedEvents.length ? "View all " + allMatchedEvents.length + " matching events" : "Search events for “" + query + "”"}</span><ArrowRight className="h-4 w-4 shrink-0" /></Link>
              </div>
              {city.id==="default"&&showListings&&!places.isPending&&!events.isPending&&!places.isFetching&&!events.isFetching&&!places.isError&&!events.isError&&!matchedPlaces.length&&!matchedEvents.length&&!matchingStories.length&&<p className="text-sm text-slate-600">Missing a place or activity? <Link to="/submit?kind=tip&topic=directory" className="inline-flex min-h-11 items-center font-semibold text-brief-accent underline">Tell the Brief what to add.</Link></p>}
              {showListings && (places.isPending || events.isPending || places.isFetching || events.isFetching) && <p role="status" className="text-xs text-[#5c685f]">Checking local listings…</p>}
              {!results.length && !matchingStories.length && !matchedPlaces.length && !matchedEvents.length && !places.isFetching && !events.isFetching && (!showListings || (!places.isPending && !events.isPending)) && <p role="status" className="text-sm text-[#5c685f]">{places.isError || events.isError ? "Some local listings are temporarily unavailable. Try the directory or calendar." : "No matching local listings in our current index. Try the directory or calendar above."}</p>}
            </div>
          ) : null}
        </div>

      </div>
    </section>
  );
}
