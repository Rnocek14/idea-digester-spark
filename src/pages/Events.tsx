import {useState,useMemo} from "react";
import {Link,useSearchParams} from "@/lib/router-compat";
import {Bookmark,CalendarDays,Search,Music2,Utensils,MapPin,ChevronRight} from "lucide-react";
import PageShell from "@/components/PageShell";
import {PageMeta} from "@/components/PageMeta";
import {useDiscoveryEvents,useSavedDiscovery,useRecurringDiscovery} from "@/hooks/useDiscoveryEvents";
import {useSavedPlans} from "@/hooks/useSavedPlans";
import SavePlanButton from "@/components/SavePlanButton";
import {eventGuide,eventPath,venueKey} from "@/lib/eventGuide";
import {formatFullDate,type EventRow} from "@/lib/eventUtils";
import {DATE_FILTERS,TOPIC_FILTERS,readDiscoveryFilters,matchesDiscovery,eventSearchScore} from "@/lib/discoveryFilters";
import {InlineSubscribeCTA} from "@/components/InlineSubscribeCTA";

function EventCard({event,cityId,showDate=false}:{event:EventRow;cityId:string;showDate?:boolean}){
 const g=eventGuide(event);
 return <li className="rounded-md border border-slate-200 bg-white flex items-start gap-3 p-3 sm:p-4">
   <Link to={eventPath(event.id)} className="group min-h-11 min-w-0 flex-1">
    <p className="text-xs font-medium text-slate-500">{[showDate?g.date:undefined,event.event_date?g.time||"Time not listed":"Recurring schedule · confirm occurrence"].filter(Boolean).join(" · ")}</p>
    <h3 className="mt-1 font-display text-lg leading-snug font-semibold text-slate-900 group-hover:text-blue-700 break-words">{g.title}</h3>
    {g.venue&&<p className="mt-1 text-sm text-slate-600 flex items-start gap-1.5"><MapPin className="h-4 w-4 shrink-0 mt-0.5"/><span className="break-words">{g.venue}</span></p>}
    {event.event_date&&!g.dateVerified&&<p className="mt-1 text-xs text-slate-500">Listed date · check organizer</p>}
    <span className="mt-1 inline-flex items-center text-xs font-medium text-blue-700">Event details <ChevronRight className="h-3 w-3"/></span>
   </Link>
   <SavePlanButton cityId={cityId} event={event} compact/>
 </li>;
}
export default function Events(){
 const [params,setParams]=useSearchParams(),[removeError,setRemoveError]=useState("");
 const {city,today,data:events=[],isLoading,isError,refetch}=useDiscoveryEvents();
 const {plans,remove}=useSavedPlans(city.id);
 const saved=params.get("view")==="saved";
 const savedQuery=useSavedDiscovery(city.id,saved?plans.map(p=>p.id):[]);
 const recurring=useRecurringDiscovery();
 const filters=readDiscoveryFilters(params);
 const filtered=useMemo(()=>events.filter(e=>matchesDiscovery(e,filters,today)),[events,filters.when,filters.topic,filters.geo,filters.venue,filters.q,today]);
 const groups=useMemo(()=>{
  const map=new Map<string,EventRow[]>();
  for(const e of filtered){const date=e.event_date!;const items=map.get(date)||[];items.push(e);map.set(date,items);}
  return [...map.entries()].map(([date,items])=>[date,filters.q.trim()?[...items].sort((a,b)=>eventSearchScore(b,filters.q)-eventSearchScore(a,filters.q)):items] as [string,EventRow[]]);
 },[filtered,filters.q]);
 const selectedVenue=filters.venue?events.find(e=>venueKey(e)===filters.venue):undefined;
 const venue=selectedVenue?eventGuide(selectedVenue).venue:"";
 const venueRows=filters.venue?events.filter(e=>venueKey(e)===filters.venue):[];
 const addresses=[...new Set(venueRows.map(e=>eventGuide(e).address).filter(Boolean))];
 function change(key:string,value:string){
  setParams(prev=>{const next=new URLSearchParams(prev);if(value&&value!=="all")next.set(key,value);else next.delete(key);return next;},{replace:true});
 }
 function clear(){setParams(prev=>{const next=new URLSearchParams(prev);for(const key of ["when","category","geo","venue","q","view"])next.delete(key);return next;},{replace:true});}
 const query=saved?savedQuery:{isLoading,isError,refetch};
 return <PageShell>
  <PageMeta title={city.city_name+" Events Calendar — What's On"} description={"Live music, dining, festivals and local events around "+city.city_name+"."} path="/events" noindex={saved||!!filters.q||!!filters.venue}/>
  <main className="mx-auto max-w-4xl px-2 sm:px-6 py-5">
   <header className="border-b border-slate-200 pb-5 mb-4">
    <p className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-slate-500"><CalendarDays className="h-4 w-4"/>{city.id==="default"?"Around the lake":"Around "+city.city_name}</p>
    <h1 className="mt-2 font-display text-4xl sm:text-5xl tracking-tight font-semibold text-slate-900">{saved?"My Plans":venue||"What's On"}</h1>
    {!saved&&venue&&<div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-600">{addresses.length===1&&<span className="flex items-center gap-1"><MapPin className="h-4 w-4"/>{addresses[0]}</span>}<span>{venueRows.length} upcoming listed {venueRows.length===1?"event":"events"}</span></div>}
    <p className="mt-2 text-sm leading-relaxed text-slate-600">{saved?"Keep everything you're thinking about doing in one place. Saved on this device.":venue?"Explore upcoming entertainment, dining events and other activities at this venue.":"Find something to do, from live music and dinner to community events."}</p>
   </header>
   <div className="mb-4 grid grid-cols-2 gap-2 rounded-md bg-stone-100 p-1" role="group" aria-label="Discovery view">
    <button type="button" aria-pressed={!saved} onClick={()=>change("view","")} className={"min-h-11 rounded px-3 text-sm font-semibold "+(!saved?"bg-white shadow-sm text-slate-900":"text-slate-600")}>Explore events</button>
    <button type="button" aria-pressed={saved} onClick={()=>change("view","saved")} className={"min-h-11 rounded px-3 text-sm font-semibold flex justify-center items-center gap-1.5 "+(saved?"bg-white shadow-sm text-slate-900":"text-slate-600")}><Bookmark className="h-4 w-4"/>My Plans{plans.length?" ("+plans.length+")":""}</button>
   </div>
   {!saved&&<section aria-label="Find local events" className="mb-5 space-y-3">
    <div className="flex flex-wrap gap-2" role="group" aria-label="When">{DATE_FILTERS.map(o=><button key={o.value} type="button" aria-pressed={filters.when===o.value} onClick={()=>change("when",o.value)} className={"min-h-11 rounded-md border px-3 text-sm "+(filters.when===o.value?"bg-[hsl(var(--lake-navy))] text-white border-[hsl(var(--lake-navy))]":"bg-white border-slate-200 text-slate-700")}>{o.label}</button>)}</div>
    <label className="block"><span className="sr-only">Search events, venues or performers</span><div className="flex items-center gap-2 border border-slate-200 rounded-md bg-white px-3"><Search className="h-4 w-4 shrink-0 text-slate-500"/><input type="search" maxLength={100} className="min-h-11 min-w-0 flex-1 text-base bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-slate-400 rounded" placeholder="Event, venue or performer" value={filters.q} onChange={e=>change("q",e.target.value)}/></div></label>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Category">{TOPIC_FILTERS.map(o=><button key={o.value} type="button" aria-pressed={filters.topic===o.value} onClick={()=>change("category",o.value)} className={"min-h-11 rounded-full border px-3 text-xs font-medium "+(filters.topic===o.value?"bg-[hsl(var(--lake-navy))] border-[hsl(var(--lake-navy))] text-white":"bg-white border-slate-200 text-slate-700")}>{o.label}</button>)}</div>
    <div className="flex flex-wrap items-center gap-3">
     <label className="flex items-center gap-2 text-xs text-slate-600">Location <select aria-label="Location" value={filters.geo} onChange={e=>change("geo",e.target.value)} className="min-h-11 rounded border border-slate-200 bg-white px-2 text-sm"><option value="all">All locations</option><option value="local">{city.city_name}</option><option value="area">{city.id==="default"?"Walworth County":"Nearby area"}</option></select></label>
     {filters.venue&&<button type="button" onClick={()=>change("venue","")} className="min-h-11 rounded border px-3 text-xs">Clear venue</button>}
     <button type="button" onClick={clear} className="min-h-11 text-sm text-blue-700 underline">Clear filters</button>
    </div>
   </section>}
   {saved&&!plans.length?<div className="rounded-md border border-dashed border-slate-300 p-8 text-center"><Bookmark className="mx-auto h-6 w-6 text-slate-500 mb-3"/><h2 className="font-display text-xl font-semibold">Nothing saved yet</h2><p className="mt-2 text-sm text-slate-600">Tap the bookmark next to any event to find it here later.</p><button type="button" onClick={()=>change("view","")} className="mt-4 min-h-11 rounded-md bg-slate-900 px-4 text-white text-sm font-semibold">Find something to do</button></div>
    :query.isLoading?<p className="py-12 text-center text-sm text-slate-500">Checking the calendar…</p>
    :query.isError?<div role="status" className="rounded border p-5"><p>Couldn't load current listings.</p><button type="button" className="min-h-11 text-sm underline" onClick={()=>void query.refetch()}>Try again</button></div>
    :saved?<div className="space-y-3">
     {removeError&&<p role="alert" className="text-sm text-amber-800">{removeError}</p>}
     <ul className="space-y-3">{plans.map(plan=>{
      const row=(savedQuery.data||[]).find(e=>e.id===plan.id);
      if(row&&(!row.event_date||row.event_date>=today))return <EventCard key={plan.id} event={row} cityId={city.id} showDate/>;
      return <li key={plan.id} className="rounded-md border border-slate-200 p-4 flex items-start gap-2"><div className="flex-1 min-w-0"><p className="font-medium break-words">{plan.title}</p><p className="text-xs text-slate-500 mt-1">{row?"Past listing":"Current listing unavailable — details may have changed."}</p>{plan.date&&<p className="text-xs text-slate-500">Originally saved for {formatFullDate(plan.date)}</p>}</div><button type="button" className="min-h-11 px-2 text-sm underline" aria-label={"Remove saved event: "+plan.title} onClick={()=>{try{remove(plan.id);setRemoveError("");}catch{setRemoveError("Unable to update saved plans.");}}}>Remove</button></li>;
     })}</ul>
    </div>
    :groups.length?<div className="space-y-7"><p role="status" className="text-xs text-slate-500">{filtered.length} listed event{filtered.length===1?"":"s"}</p>{groups.map(([date,items])=><section key={date} aria-label={formatFullDate(date)}><h2 className="mb-3 border-b border-slate-200 pb-2 font-display text-xl font-semibold">{date===today?"Today · ":""}{formatFullDate(date)}</h2><ul className="space-y-2">{items.map(event=><EventCard key={event.id} event={event} cityId={city.id}/>)}</ul></section>)}</div>
    :<div className="rounded-md border border-dashed border-slate-300 py-10 px-4 text-center"><h2 className="font-display text-xl font-semibold">No matching listings yet</h2><p className="mt-2 text-sm text-slate-600">Try another date, clear a filter, or tell us what's happening.</p><button type="button" className="mt-3 min-h-11 rounded border px-4 text-sm" onClick={clear}>Clear filters</button></div>}
   {!saved&&!filters.q&&!filters.venue&&filters.when==="all"&&(filters.topic==="all"||filters.topic==="music")&&!!recurring.data?.length&&<section className="mt-7 space-y-3"><h2 className="font-display text-xl font-semibold">Regular entertainment</h2><p className="text-sm text-slate-600">Recurring schedules, not confirmed individual performances.</p><ul className="space-y-2">{recurring.data.slice(0,8).map(event=><EventCard key={event.id} event={event} cityId={city.id}/>)}</ul></section>}
   <div className="mt-8 border-t border-slate-200 pt-5 space-y-4">
    <h2 className="font-display text-xl font-semibold">More around town</h2>
    <div className="grid sm:grid-cols-2 gap-2">
     <Link to="/nightlife" className="flex min-h-12 items-center gap-2 rounded border border-slate-200 p-3 text-sm font-medium"><Music2 className="h-4 w-4"/>Live music & nightlife <ChevronRight className="ml-auto h-4 w-4"/></Link>
     <Link to="/eats" className="flex min-h-12 items-center gap-2 rounded border border-slate-200 p-3 text-sm font-medium"><Utensils className="h-4 w-4"/>Dining & local specials <ChevronRight className="ml-auto h-4 w-4"/></Link>
    </div>
    <Link to="/submit?kind=event" className="inline-flex min-h-11 items-center text-sm font-medium text-blue-700 hover:underline">Hosting an event? Add it to Brief →</Link>
    <InlineSubscribeCTA/>
   </div>
  </main>
 </PageShell>;
}
