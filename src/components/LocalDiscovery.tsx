import { useEffect, useState } from "react";
import { ArrowRight, MapPin, Search, X } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { useCityConfig } from "@/hooks/useCityConfig";
import { useLocalPlaces } from "@/hooks/useLocalPlaces";
import { useDiscoveryEvents } from "@/hooks/useDiscoveryEvents";
import { findDestinations, localDestinations, localSearchPath, matchesLocalQuery, townDateLabel } from "@/lib/localDiscovery";
import { discoveryPath, eventGuide, eventPath } from "@/lib/eventGuide";
import TownPhoto from "@/components/TownPhoto";
import { seasonalGuide, townGreeting, townMastheadPhoto } from "@/lib/townAtmosphere";
import { discoveryToday } from "@/hooks/useDiscoveryEvents";

type SearchStory = { id: string; title: string; category?: string | null; geo_label?: string | null; event_date?: string | null | undefined };

export default function LocalDiscovery({ stories = [] }: { stories?: SearchStory[] }) {
  const city = useCityConfig();
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setReady(true);
    const sync = () => setNow(new Date());
    sync();
    const timer = window.setInterval(sync, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const searching = query.trim().length > 0;
  const showListings = query.trim().length >= 2;
  const places = useLocalPlaces(showListings);
  const events = useDiscoveryEvents();
  const destinations = localDestinations(city.id);

  const quick = destinations.filter(item => ["food", "places", "weekend", "music"].includes(item.key));
  const results = findDestinations(city.id, query);
  const matchingStories = searching ? stories.filter(s => s.title && matchesLocalQuery(query, [s.title, s.category, s.geo_label])).slice(0, 6) : [];
  const matchedPlaces = showListings ? (places.data ?? []).filter(p => matchesLocalQuery(query, [p.name,p.category,p.address,p.description])).slice(0,4) : [];
  const matchedEvents = showListings ? (events.data ?? []).filter(e => {
    const g = eventGuide(e);
    return matchesLocalQuery(query,[g.title,g.venue,g.performer,g.address,e.category,e.geo_label]);
  }).slice(0,4) : [];
  const photo = townMastheadPhoto(city.id);
  const season = now ? seasonalGuide(city.id, discoveryToday(city, now)) : undefined;
  const greeting = now ? townGreeting(city.timezone, now) : "Welcome home";

  return (
    <section id="discover" aria-labelledby="discover-title" className="mx-auto max-w-[1500px] px-4 pb-3 sm:px-6 xl:px-8">
      <div className="overflow-hidden rounded-2xl border border-[#ded9cb] bg-[#fffdf8]">
        <div className="px-4 pb-1 pt-4 sm:px-6 sm:pt-5">
          <div className={photo ? "grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] sm:gap-6" : "block"}>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-1.5 text-xs font-medium text-[#5c685f] sm:text-sm">
                <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />{city.city_name}
                {now && <span>· {townDateLabel(city.timezone, now)}</span>}
              </p>
              <h1 id="discover-title" className="mt-2 font-display text-[27px] font-bold leading-[1.15] tracking-tight text-[#273e39] sm:text-[40px] xl:text-5xl">
                {greeting}, {city.city_name}.
              </h1>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#505a52] sm:text-base">
                A little news, a little inspiration, and everything happening close to home.
              </p>
              {season && <Link to={season.path} className="mt-2 inline-flex min-h-11 max-w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-semibold hover:underline" style={{color:season.accent,backgroundColor:season.surface}}>
                {season.label}<ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0"/>
              </Link>}
            </div>
            {photo && <TownPhoto key={photo.id} photo={photo} masthead />}
          </div>
          <label className="mt-4 block">
            <span className="sr-only">Find local information</span>
            <span className="flex min-h-12 items-center gap-3 rounded-lg border border-[#d6d1c5] bg-white px-3 focus-within:border-[#526d60] focus-within:ring-2 focus-within:ring-[#d7e1d6]">
              <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-[#627066]" />
              <input type="search" aria-label="Find local information" data-ready={ready} disabled={!ready} value={query} onChange={event => setQuery(event.target.value)} maxLength={100}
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
              {matchedPlaces.length > 0 && <div>
                <h2 className="mb-2 text-xs font-semibold text-[#5c685f]">Local places</h2>
                <ul className="divide-y divide-[#e6e2d8]">
                  {matchedPlaces.map(place => <li key={place.id}><Link to={localSearchPath("/directory",place.name)} className="flex min-h-12 items-center justify-between gap-3 py-2 text-sm font-semibold text-[#273e39] hover:underline"><span className="min-w-0 break-words">{place.name}<span className="block text-xs font-normal text-[#5c685f]">{place.address || place.category}</span></span><ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#627066]"/></Link></li>)}
                </ul>
              </div>}
              {matchedEvents.length > 0 && <div>
                <h2 className="mb-2 text-xs font-semibold text-[#5c685f]">Upcoming events</h2>
                <ul className="divide-y divide-[#e6e2d8]">
                  {matchedEvents.map(event => { const g=eventGuide(event); return <li key={event.id}><Link to={eventPath(event.id)} className="flex min-h-12 items-center justify-between gap-3 py-2 text-sm font-semibold text-[#273e39] hover:underline"><span className="min-w-0">{g.title}<span className="block text-xs font-normal text-[#5c685f]">{[g.date,g.venue].filter(Boolean).join(" · ")}</span></span><ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#627066]"/></Link></li>; })}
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
              {showListings && (places.isFetching || events.isFetching) && <p role="status" className="text-xs text-[#5c685f]">Checking local listings…</p>}
              {!results.length && !matchingStories.length && !matchedPlaces.length && !matchedEvents.length && !places.isFetching && !events.isFetching && <p role="status" className="text-sm text-[#5c685f]">{places.isError || events.isError ? "Some local listings are temporarily unavailable. Try the directory or calendar." : "No matching local listings in our current index. Try the directory or calendar above."}</p>}
            </div>
          ) : (
            <div className="mt-1 flex flex-wrap items-center gap-x-4" aria-label="Popular local discoveries">
              {quick.map(item => <Link key={item.key} to={item.to} className="inline-flex min-h-11 items-center text-xs font-semibold text-[#405c4d] underline decoration-[#c2d0c3] underline-offset-4 hover:decoration-[#405c4d] sm:text-sm">{item.label === "Local shops & services" ? "Shop local" : item.label}</Link>)}
            </div>
          )}
        </div>

      </div>
    </section>
  );
}
