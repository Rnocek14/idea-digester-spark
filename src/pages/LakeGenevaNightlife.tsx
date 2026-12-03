import {Link} from "@/lib/router-compat";
import {Moon,Music,MapPin,Clock} from "lucide-react";
import PageShell from "@/components/PageShell";
import {PageMeta} from "@/components/PageMeta";
import {InlineSubscribeCTA} from "@/components/InlineSubscribeCTA";
import {useDiscoveryEvents,useRecurringDiscovery} from "@/hooks/useDiscoveryEvents";
import {eventGuide,eventPath,isMusicListing,venueKey,venueCalendarPath} from "@/lib/eventGuide";
import {weekendBounds,addCalendarDays} from "@/lib/briefEditorial";
import type {EventRow} from "@/lib/eventUtils";

function EventCard({event}:{event:EventRow}){
 const g=eventGuide(event);
 return <article className="rounded-md border border-slate-200 bg-white p-4 space-y-2">
  <p className="text-xs font-mono uppercase tracking-wider text-slate-500">{g.date||"Recurring schedule · occurrence not confirmed"}</p>
  <Link to={eventPath(event.id)} className="block font-display text-lg font-semibold text-slate-900 hover:text-blue-700">{g.title}</Link>
  <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-600">
   {g.venue&&<span className="inline-flex gap-1 items-center"><MapPin className="h-4 w-4"/>{g.venue}</span>}
   <span className="inline-flex gap-1 items-center"><Clock className="h-4 w-4"/>{g.time||"Time not supplied"}</span>
  </div>
  {g.recurring.length>0&&!event.event_date&&<p className="text-xs text-slate-600 capitalize">{g.recurring.join(", ")} · confirm with venue</p>}
  <Link to={eventPath(event.id)} className="inline-flex min-h-10 items-center text-sm font-medium text-blue-700 hover:underline">Event details →</Link>
 </article>;
}
export default function LakeGenevaNightlife(){
 const {city,today,data=[],isLoading,isError,refetch}=useDiscoveryEvents();
 const recurring=useRecurringDiscovery();
 const music=data.filter(isMusicListing);
 const {friday,sunday}=weekendBounds(today);
 const tonight=music.filter(e=>e.event_date===today);
 const weekend=music.filter(e=>e.event_date!==today&&e.event_date!>=friday&&e.event_date!<=sunday);
 const next=music.filter(e=>e.event_date!==today&&!weekend.some(w=>w.id===e.id)&&e.event_date!<=addCalendarDays(today,14));
 const venues=[...new Map(music.filter(e=>venueKey(e)).map(e=>[venueKey(e),e])).values()].slice(0,12);
 return <PageShell>
  <PageMeta title={city.city_name+" Nightlife — Live Music & Entertainment"} description={"Live music and local entertainment around "+city.city_name+". Find listed dates, venues and organizer details."} path="/nightlife"/>
  <header className="mb-7 rounded-md bg-slate-900 px-5 sm:px-8 py-8 text-white" style={{backgroundColor:"hsl(var(--lake-navy))"}}>
   <p className="flex items-center gap-2 text-xs uppercase tracking-widest text-white/80"><Moon className="h-5 w-5"/>{city.city_name} After Dark</p>
   <h1 className="mt-3 font-display text-3xl sm:text-4xl font-bold">Nightlife & live music</h1>
   <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/90">Find a performance, see the venue and make your plans right here on the Brief.</p>
   <Link to="/events" className="mt-3 inline-flex min-h-10 items-center gap-2 text-sm font-medium underline"><Music className="h-4 w-4"/> All local events</Link>
  </header>
  <div className="grid gap-7 lg:grid-cols-3">
   <main className="space-y-7 lg:col-span-2">
    {isLoading?<p className="py-8 text-sm text-slate-500">Checking the entertainment calendar…</p>:isError?<div role="status" className="rounded border p-4 text-sm">The calendar is temporarily unavailable. <button type="button" onClick={()=>void refetch()} className="underline">Try again</button></div>:<>
     {[{title:"Tonight",rows:tonight,empty:"No dated live entertainment listings for today."},{title:"This weekend",rows:weekend,empty:"No dated weekend listings yet."},{title:"Coming up",rows:next,empty:"No additional listings in the next 14 days."}].map(section=><section key={section.title} className="space-y-3"><h2 className="font-display text-2xl font-semibold">{section.title}</h2>{section.rows.length?section.rows.map(event=><EventCard key={event.id} event={event}/>):<p className="text-sm text-slate-500">{section.empty} <Link to="/submit?kind=event" className="text-blue-700 hover:underline">Tell us what's on.</Link></p>}</section>)}
    </>}
    {recurring.data&&recurring.data.length>0&&<section className="space-y-3"><h2 className="font-display text-2xl font-semibold">Regular entertainment</h2><p className="text-sm text-slate-600">These venues list recurring schedules. Individual upcoming performances have not been confirmed.</p>{recurring.data.slice(0,10).map(event=><EventCard key={event.id} event={event}/>)}</section>}
    <InlineSubscribeCTA/>
   </main>
   <aside className="space-y-4"><section className="border border-slate-200 rounded-md bg-stone-50 p-4"><h2 className="font-display text-xl font-semibold">Explore venues</h2><p className="mt-2 text-xs text-slate-500">Venues with upcoming listed entertainment.</p>{venues.length?<ul className="mt-2 divide-y divide-slate-200">{venues.map(e=><li key={venueKey(e)}><Link to={venueCalendarPath(e)} className="block py-3 text-sm font-medium hover:text-blue-700">{eventGuide(e).venue||e.title} →</Link></li>)}</ul>:<p className="mt-2 text-sm text-slate-500">No venues listed yet.</p>}</section><Link to="/submit?kind=event" className="block rounded border border-slate-200 p-4 text-sm font-medium text-blue-700 hover:underline">Performing or hosting an event? Submit it to Brief →</Link></aside>
  </div>
 </PageShell>;
}
