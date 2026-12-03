import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, Compass, MapPin, Store } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { useCityConfig } from "@/hooks/useCityConfig";
import { useDiscoveryEvents } from "@/hooks/useDiscoveryEvents";
import { supabase } from "@/integrations/supabase/client";
import { dailyLocalGuide, featuredLocalPlace, weeklyTradition } from "@/lib/townExperience";
import { eventGuide, eventPath } from "@/lib/eventGuide";
import { localSearchPath } from "@/lib/localDiscovery";

const categoryLabels: Record<string,string> = { dining: "Food & drink", retail: "Local shopping", entertainment: "Entertainment", service: "Local services", marina: "On the water" };

export default function TownDiscoveries({ onExplore, full = false }: { onExplore?: () => void; full?: boolean }) {
  const city = useCityConfig();
  const events = useDiscoveryEvents();
  const places = useQuery({
    queryKey: ["town-discovery-places", city.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("business_profiles")
        .select("id,name,category,address").eq("city_id",city.id).eq("status","active")
        .or("is_hidden.is.null,is_hidden.eq.false").is("merged_into_id",null).order("id").limit(500);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
  const guide = dailyLocalGuide(city.id,events.today);
  const place = featuredLocalPlace(places.data ?? [],events.today);
  const tradition = weeklyTradition(city.id,events.today);
  const nextEvent = events.data?.find(e => e.event_date && e.event_date >= events.today);
  const g = nextEvent ? eventGuide(nextEvent) : null;
  const tile = "group flex min-w-0 items-start gap-3 rounded-lg border border-[#e3ded2] bg-white p-3 hover:border-[#a6b5a6] hover:bg-[#f9f8f3] sm:p-4";
  const heading = "mt-0.5 font-display text-[17px] font-semibold leading-snug text-[#273e39] group-hover:underline";
  const label = "text-xs font-semibold text-[#627064]";
  return (
    <section aria-label="Daily local discoveries" className="mb-6 rounded-xl border border-[#ded9cb] bg-[#fffdf8] p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div><p className="text-xs font-semibold text-[#9b5948]">A little local inspiration</p><h2 className="mt-1 font-display text-xl font-bold leading-tight text-[#273e39] sm:text-2xl">{full ? "Discover something close to home" : "Something to discover today"}</h2></div>
        {!full && <button type="button" onClick={onExplore} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#405c4d] hover:underline">Explore town <ArrowRight className="h-4 w-4" aria-hidden="true"/></button>}
      </div>
      <div className={full ? "grid gap-3 sm:grid-cols-2" : "grid gap-2"}>
        <Link to={tradition.path} className={tile}>
          <CalendarDays className="mt-1 h-5 w-5 shrink-0 text-[#9b5948]" aria-hidden="true"/>
          <div className="min-w-0 flex-1"><p className={label}>A little town tradition</p><h3 className={heading}>{tradition.title}</h3><p className="mt-1 text-sm leading-relaxed text-[#505a52]">{tradition.description}</p></div>
          <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#627064]" aria-hidden="true"/>
        </Link>
        {place ? <Link to={localSearchPath("/directory",place.name)} className={tile}>
          <Store className="mt-1 h-5 w-5 shrink-0 text-[#526d60]" aria-hidden="true"/>
          <div className="min-w-0 flex-1"><p className={label}>From Main Street · {categoryLabels[place.category || ""] || "Local place"}</p><h3 className={heading}>{place.name}</h3><p className="mt-1 break-words text-sm text-[#505a52]">{place.address}</p><p className="mt-2 text-xs text-[#627064]">From our local directory</p></div>
          <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#627064]" aria-hidden="true"/>
        </Link> : <Link to="/directory" className={tile}>
          <Store className="mt-1 h-5 w-5 shrink-0 text-[#526d60]" aria-hidden="true"/><div className="min-w-0"><p className={label}>From Main Street</p><h3 className={heading}>Find a local favorite</h3><p className="mt-1 text-sm text-[#505a52]">{places.isError ? "Daily place unavailable. Browse the directory." : "Explore shops, restaurants and services."}</p></div>
        </Link>}
        {nextEvent && g ? <Link to={eventPath(nextEvent.id)} className={tile}>
          <CalendarDays className="mt-1 h-5 w-5 shrink-0 text-[#8b6541]" aria-hidden="true"/>
          <div className="min-w-0 flex-1"><p className={label}>On the calendar · {nextEvent.event_date === events.today ? "Today" : g.date}</p><h3 className={heading}>{g.title}</h3><p className="mt-1 text-sm text-[#505a52]">{[g.venue,g.time].filter(Boolean).join(" · ") || "See the listing for details."}</p></div>
          <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#627064]" aria-hidden="true"/>
        </Link> : <Link to="/events" className={tile}>
          <CalendarDays className="mt-1 h-5 w-5 shrink-0 text-[#8b6541]" aria-hidden="true"/><div className="min-w-0"><p className={label}>On the calendar</p><h3 className={heading}>Make a plan</h3><p className="mt-1 text-sm text-[#505a52]">{events.isError ? "Upcoming listings are temporarily unavailable." : "Browse the local calendar."}</p></div>
        </Link>}
        {full && guide && <Link to={guide.path} className={tile}>
          <Compass className="mt-1 h-5 w-5 shrink-0 text-[#526d60]" aria-hidden="true"/>
          <div className="min-w-0 flex-1"><p className={label}><MapPin className="mr-1 inline h-3.5 w-3.5" aria-hidden="true"/>{guide.area} · Rediscover your town</p><h3 className={heading}>{guide.title}</h3><p className="mt-1 text-sm leading-relaxed text-[#505a52]">{guide.description}</p></div>
          <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#627064]" aria-hidden="true"/>
        </Link>}
      </div>
      {full && <p className="mt-3 text-xs leading-relaxed text-[#627064]">Discoveries rotate with the local calendar. Check original event and business information before making plans.</p>}
    </section>
  );
}
