import SavePlanButton from "@/components/SavePlanButton";
import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {Link,useParams} from "@/lib/router-compat";
import {getSiteOrigin} from "@/lib/cityId";
import {useCityConfig} from "@/hooks/useCityConfig";
import {useDiscoveryEvents,DISCOVERY_COLUMNS,discoveryToday} from "@/hooks/useDiscoveryEvents";
import {ArrowLeft,CalendarDays,Clock,ExternalLink,MapPin,Share2,Music2} from "lucide-react";
import {supabase} from "@/integrations/supabase/client";
import PageShell from "@/components/PageShell";
import {PageMeta} from "@/components/PageMeta";
import {Button} from "@/components/ui/button";
import {InlineSubscribeCTA} from "@/components/InlineSubscribeCTA";
import {downloadIcs,formatFullDate,validEventDate,validTimezone,type EventRow} from "@/lib/eventUtils";
import {eventGuide,canShowEvent,eventPath,venueKey,venueCalendarPath} from "@/lib/eventGuide";
import {shareBrief} from "@/lib/shareBrief";
import {usePageView,pillarFromCategory} from "@/lib/trackStoryEvent";

export default function EventDetail(){
 const {id}=useParams<{id:string}>();
 const city=useCityConfig();
 const today=discoveryToday(city);
 const validId=!!id&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
 const {data:event,isLoading,isError,refetch}=useQuery({
  queryKey:["event-detail",city.id,id],enabled:validId,
  queryFn:async()=>{
   const {data,error}=await supabase.from("content_queue").select(DISCOVERY_COLUMNS)
    .eq("city_id",city.id).eq("id",id!).gte("geo_tier",1).lte("geo_tier",2)
    .in("status",["published","auto_published"]).in("safety_level",["safe","soft_sensitive"]).maybeSingle();
   if(error)throw error;
   const row=data as EventRow|null;
   return row&&canShowEvent(row,city.id)?row:null;
  },staleTime:60_000,
 });
 const calendar=useDiscoveryEvents();
 const [shareStatus,setShareStatus]=useState("");
 usePageView({pillar:pillarFromCategory(event?.category),entityType:"event",entityId:event?.id??null,slug:id,enabled:!!event});
 if(isLoading)return <PageShell><div className="mx-auto max-w-3xl py-16 text-center text-sm text-slate-500">Loading event…</div></PageShell>;
 if(isError)return <PageShell><div className="mx-auto max-w-xl py-14 space-y-3 text-center"><h1 className="text-xl font-semibold">Event temporarily unavailable</h1><Button variant="outline" onClick={()=>void refetch()}>Try again</Button><p><Link to="/events" className="underline">Browse all events</Link></p></div></PageShell>;
 if(!event)return <PageShell><PageMeta title={"Event unavailable — "+city.site_name} description="This event is not available in this edition." path={eventPath(id||"unavailable")} noindex/><div className="mx-auto max-w-xl py-14 space-y-3 text-center"><h1 className="text-xl font-semibold">Event unavailable</h1><p className="text-sm text-slate-600">It may have ended, been removed or require a schedule correction.</p><Link to="/events" className="text-blue-700 underline">Browse upcoming events</Link></div></PageShell>;
 const g=eventGuide(event);
 const past=!!event.event_date&&event.event_date<today;
 const dated=validEventDate(event.event_date);
 const key=venueKey(event);
 const all=calendar.data||[];
 const sameVenue=key?all.filter(e=>e.id!==event.id&&venueKey(e)===key).slice(0,5):[];
 const sameDay=dated&&!past?all.filter(e=>e.id!==event.id&&e.event_date===event.event_date&&!sameVenue.some(v=>v.id===e.id)).slice(0,4):[];
 const url=getSiteOrigin(city.site_domain)+eventPath(event.id);
 const share=async()=>{const result=await shareBrief(g.title,url);setShareStatus(result==="copied"?"Event link copied.":result==="unavailable"?"Copy this page’s address to share it.":"");};
 const timed=!!g.time&&!!validTimezone(city.timezone);
 // Do not invent an address, admission, end time or current cancellation state.
 const structured=dated&&g.dateVerified&&!past&&g.venue?{
  "@context":"https://schema.org","@type":"Event",name:g.title,startDate:event.event_date,
  location:{"@type":"Place",name:g.venue,...(g.address?{address:g.address}:{})},
  description:g.lead,url
 }:undefined;
 return <PageShell>
  <PageMeta title={g.title+" — "+city.site_name} description={g.lead} path={eventPath(event.id)} ogType="article" jsonLd={structured} noindex={!g.dateVerified||past||!g.source}/>
  <article className="mx-auto max-w-3xl px-2 sm:px-6 py-6">
   <div className="flex flex-wrap items-center justify-between gap-2 mb-5"><Link to="/events" className="inline-flex min-h-10 items-center gap-2 text-sm text-slate-600 hover:text-slate-900"><ArrowLeft className="h-4 w-4"/> What’s On</Link><Link to="/events?view=saved" className="text-sm text-blue-700 underline">My Plans</Link></div>
   <header className="pb-5 border-b border-slate-200">
    <p className="mb-2 flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-slate-500">{g.music?<Music2 className="h-4 w-4"/>:<CalendarDays className="h-4 w-4"/>} {g.music?"Live entertainment":"Around town"} · {city.site_name}</p>
    <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight break-words">{g.title}</h1>
    <p className="mt-3 text-sm text-slate-600">{past?"Past event":g.dateVerified?"Source date recorded":dated?"Listed event · date not independently confirmed":"Recurring listing · next occurrence unconfirmed"}</p>
   </header>
   <section className="my-5 rounded-md border border-slate-200 bg-stone-50 p-4 sm:p-5 space-y-4" aria-label="Plan your visit">
    <h2 className="font-display text-xl font-semibold text-slate-900">Plan your visit</h2>
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
     <div><dt className="flex items-center gap-1.5 text-xs text-slate-500"><CalendarDays className="h-4 w-4"/> Date</dt><dd className="mt-1 font-semibold">{g.date||g.recurring.map(d=>d[0]!.toUpperCase()+d.slice(1)).join(", ")||"Not listed"}</dd></div>
     <div><dt className="flex items-center gap-1.5 text-xs text-slate-500"><Clock className="h-4 w-4"/> Listed start</dt><dd className="mt-1 font-semibold">{g.time||"Time not supplied"}{timed?<span className="ml-1 font-normal text-xs text-slate-500">local time</span>:null}</dd></div>
     <div><dt className="flex items-center gap-1.5 text-xs text-slate-500"><MapPin className="h-4 w-4"/> Venue</dt><dd className="mt-1 font-semibold break-words">{key&&g.venue?<Link to={venueCalendarPath(event)} className="text-blue-700 underline">{g.venue}</Link>:g.venue||"Venue not supplied"}</dd>{g.address&&<dd className="text-xs text-slate-600">{g.address}</dd>}</div>
     <div><dt className="text-xs text-slate-500">Admission</dt><dd className="mt-1 font-semibold">{g.price||"Check with organizer"}</dd></div>
    </dl>
    <div className="flex flex-wrap gap-2">
     {!past&&<SavePlanButton cityId={city.id} event={event}/>}
     {dated&&!past&&<Button size="sm" className="min-h-11" onClick={()=>downloadIcs(event,city.timezone,url)}><CalendarDays className="h-4 w-4 mr-2"/>{timed?"Add to calendar":"Save date"}</Button>}
     <Button size="sm" variant="outline" className="min-h-11" onClick={()=>void share()}><Share2 className="h-4 w-4 mr-2"/>Share event</Button>
    </div>
    {shareStatus&&<p role="status" className="text-xs text-slate-600">{shareStatus}</p>}
   </section>
   <section className="py-3 space-y-3">
    <h2 className="font-display text-2xl font-semibold">What's happening</h2>
    <p className="text-base leading-relaxed text-slate-800">{g.lead}</p>
    <p className="text-sm leading-relaxed text-slate-600">{past?"This listing is retained for reference.":!dated?"The schedule is recurring; a specific upcoming performance has not been confirmed. Check the organizer before making plans.":"This Brief listing brings the available details together. Check the organizer for schedule changes, admission and reservations."}</p>
   </section>
   {g.venue&&<section className="my-6 border-t border-slate-200 pt-5 space-y-3">
    <p className="text-xs font-mono uppercase tracking-widest text-slate-500">Around this venue</p>
    <h2 className="font-display text-xl font-semibold">{key?<Link to={venueCalendarPath(event)} className="hover:text-blue-700">{g.venue} →</Link>:g.venue}</h2>
    {g.address&&<p className="text-sm text-slate-600">{g.address}</p>}
    {sameVenue.length>0&&<ul className="divide-y divide-slate-100">{sameVenue.map(e=><li key={e.id}><Link to={eventPath(e.id)} className="block py-3 hover:text-blue-700"><span className="block text-sm font-medium">{e.title}</span><span className="text-xs text-slate-500">{formatFullDate(e.event_date!)}</span></Link></li>)}</ul>}
    {key&&<Link to={venueCalendarPath(event)} className="inline-flex min-h-10 items-center text-sm font-medium text-blue-700 hover:underline">Browse upcoming events at this venue →</Link>}
   </section>}
   {sameDay.length>0&&<section className="my-6 border-t border-slate-200 pt-5"><h2 className="font-display text-xl font-semibold mb-2">Also on this day</h2><ul className="divide-y divide-slate-100">{sameDay.map(e=><li key={e.id}><Link to={eventPath(e.id)} className="block py-3 text-sm font-medium hover:text-blue-700">{e.title}</Link></li>)}</ul></section>}
   <aside className="mt-6 rounded border border-slate-200 p-4 space-y-2">
    <h2 className="text-sm font-semibold">Source & updates</h2>
    <p className="text-sm text-slate-600">Prepared from the listing’s recorded facts. Confirm changes directly with the organizer.</p>
    {g.source?<a href={g.source} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-blue-700 hover:underline">Original listing / booking information <ExternalLink className="h-4 w-4"/></a>:<p className="text-xs text-slate-500">No public organizer link was supplied.</p>}
    <Link to="/submit?kind=event" className="block text-sm text-blue-700 hover:underline">Suggest a correction or submit an event</Link>
   </aside>
   <InlineSubscribeCTA/>
  </article>
 </PageShell>;
}
