import { CalendarDays, ArrowRight } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { useDiscoveryEvents } from "@/hooks/useDiscoveryEvents";
import { eventGuide,eventPath } from "@/lib/eventGuide";
import { residentAgenda,type AgendaMode } from "@/lib/residentFlow";
import SavePlanButton from "@/components/SavePlanButton";

/** Calendar facts, not assertions of real-time attendance or business hours. */
export default function ResidentAgenda({mode="daily"}:{mode?:AgendaMode}) {
 const events=useDiscoveryEvents();
 const items=residentAgenda(events.data || [],events.today,mode);
 const fish=mode==="fish-fry";
 const title=fish?"Upcoming fish fry events":mode==="today"?"On today's calendar":mode==="weekend"?"This weekend":mode==="week"?"Next seven days":"Make a little plan";
 const url=fish?"/events?q=fish%20fry":mode==="today"||mode==="weekend"||mode==="week"?"/events?when="+mode:"/events";
 return <section aria-label={title} className="mb-4 rounded-xl border border-[#ded9cb] bg-[#fffdf8] p-3 sm:p-4">
   <div className="flex flex-wrap items-center justify-between gap-1">
    <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-brief-ink"><CalendarDays className="h-5 w-5 shrink-0 text-brief-secondary" aria-hidden="true"/>{title}</h2>
    <Link to={url} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brief-accent hover:underline">{fish?"All fish fry events":mode==="today"?"All today’s events":mode==="weekend"?"All weekend events":"Full calendar"} <ArrowRight className="h-4 w-4" aria-hidden="true"/></Link>
   </div>
   {events.isPending?<p role="status" className="text-sm text-slate-600">Checking the calendar…</p>:events.isError?<div role="status" className="text-sm text-slate-600">Calendar temporarily unavailable. <button type="button" onClick={()=>void events.refetch()} className="min-h-11 underline">Try again</button></div>:items.length?<ul className="divide-y divide-[#e3ded2]">
    {items.map(event=>{const g=eventGuide(event);return <li key={event.id} className="flex items-start gap-2 py-2">
     <Link to={eventPath(event.id)} className="min-w-0 flex-1 rounded py-1 hover:underline">
      <p className="text-xs font-medium text-brief-accent">{event.event_date===events.today?"Today":g.date} · {g.time||"Time not listed"}</p>
      <p className="mt-1 text-sm font-semibold leading-snug text-brief-ink break-words">{g.title}</p>
      {g.venue&&<p className="mt-1 text-xs text-slate-600 break-words">{g.venue}</p>}
     </Link>
     <SavePlanButton cityId={events.city.id} event={event} compact/>
    </li>})}
   </ul>:<p className="py-2 text-sm text-slate-600">{fish?"No dated fish fry events in the current calendar. Check the venue before visiting.":mode==="today"?"No events listed for today. Check the full calendar for future plans.":mode==="weekend"?"No weekend events are listed yet. Try the next seven days.":mode==="week"?"No events listed for the next seven days. Browse the full calendar.":"No upcoming events are listed yet. Tell us what's happening."}</p>}
   {mode==="daily"&&<div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#e3ded2] pt-2">
    {[["Today","/events?when=today"],["This weekend","/events?when=weekend"],["Find food & drink","/eats"],["Shop local","/directory"]].map(([label,path])=><Link key={path} to={path!} className="flex min-h-11 min-w-0 items-center justify-between gap-1 rounded-md bg-brief-selected px-2.5 py-2 text-xs font-semibold leading-snug text-brief-ink hover:underline sm:text-sm">{label}<ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true"/></Link>)}
   </div>}
   {fish&&<p className="mt-2 text-xs text-slate-600">Dates are listed by sources; check the organizer for current hours, menus and availability.</p>}
 </section>;
}
