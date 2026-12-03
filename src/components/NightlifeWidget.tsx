import {useState} from "react";
import {Link} from "@/lib/router-compat";
import {useDiscoveryEvents} from "@/hooks/useDiscoveryEvents";
import {eventGuide,eventPath,isMusicListing} from "@/lib/eventGuide";
import {weekendBounds,addCalendarDays} from "@/lib/briefEditorial";
import type {EventRow} from "@/lib/eventUtils";

interface NightlifeWidgetProps{
 tonightOnly?:boolean;showTonightsPick?:boolean;showLaterPick?:boolean;showModeToggle?:boolean;
}
function Listing({event,showDate=false}:{event:EventRow;showDate?:boolean}){
 const g=eventGuide(event);
 return <Link to={eventPath(event.id)} className="block py-3 border-b border-slate-100 last:border-0 group min-h-11">
  {showDate&&<p className="text-xs font-mono text-slate-500">{g.date}</p>}
  <p className="text-sm font-medium text-slate-900 group-hover:text-blue-700">{g.performer||g.title}</p>
  <p className="text-xs text-slate-600 mt-1">{[g.venue,g.time||"Time not listed"].filter(Boolean).join(" · ")}</p>
 </Link>;
}
export default function NightlifeWidget({tonightOnly=false,showTonightsPick=false,showLaterPick=false,showModeToggle=false}:NightlifeWidgetProps){
 const {data=[],today,isLoading,isError}=useDiscoveryEvents();
 const [mode,setMode]=useState<"tonight"|"weekend">("tonight");
 const music=data.filter(isMusicListing);
 const {friday,sunday}=weekendBounds(today);
 const tonight=music.filter(e=>e.event_date===today);
 const weekend=music.filter(e=>e.event_date!>=friday&&e.event_date!<=sunday);
 const upcoming=music.filter(e=>e.event_date!>today&&e.event_date!<=addCalendarDays(today,3));
 const showWeekend=showModeToggle&&mode==="weekend";
 const rows=showWeekend?weekend:tonight;
 const pick=!showWeekend&&showTonightsPick?rows[0]:showLaterPick&&!rows.length?upcoming[0]:undefined;
 if(!tonightOnly&&!showModeToggle&&!pick&&!rows.length&&!upcoming.length&&!isLoading&&!isError)return null;
 return <aside className="rounded-md border border-slate-200 bg-white p-4 sm:p-5">
   <div className="flex flex-wrap gap-2 items-center justify-between"><h2 className="text-xs font-mono uppercase tracking-wider text-slate-600 font-semibold">Live music & nightlife</h2>{showModeToggle&&<div className="flex gap-1" role="group" aria-label="Entertainment dates">{(["tonight","weekend"] as const).map(v=><button type="button" key={v} aria-pressed={mode===v} onClick={()=>setMode(v)} className={"min-h-10 rounded border px-2 text-xs capitalize "+(mode===v?"bg-slate-900 text-white":"text-slate-600")}>{v}</button>)}</div>}</div>
   {isLoading?<p className="py-3 text-sm text-slate-500">Checking local listings…</p>:isError?<p className="py-3 text-sm text-slate-500">Entertainment listings temporarily unavailable.</p>:<>
    {pick&&<div className="mt-3 rounded border border-slate-200 bg-stone-50 px-3"><p className="pt-2 text-[11px] font-mono uppercase text-slate-500">{pick.event_date===today?"Tonight’s listing":"Coming up"}</p><Listing event={pick} showDate={pick.event_date!==today}/></div>}
    <div>{rows.filter(e=>e.id!==pick?.id).slice(0,5).map(event=><Listing key={event.id} event={event} showDate={showWeekend}/>)}</div>
    {!rows.length&&!pick&&<p className="py-3 text-sm text-slate-600">No dated entertainment listings {showWeekend?"for this weekend":"for tonight"} yet.</p>}
    {!tonightOnly&&!showWeekend&&upcoming.filter(e=>e.id!==pick?.id).length>0&&<div className="mt-2"><p className="text-xs font-mono uppercase text-slate-500">Coming up</p>{upcoming.filter(e=>e.id!==pick?.id).slice(0,3).map(event=><Listing key={event.id} event={event} showDate/>)}</div>}
   </>}
   <Link to="/nightlife" className="mt-2 inline-flex min-h-10 items-center text-xs font-medium text-blue-700 hover:underline">Browse live music & nightlife →</Link>
 </aside>;
}
