import {useState,useEffect} from "react";
import {Link} from "@/lib/router-compat";
import {useCityConfig} from "@/hooks/useCityConfig";
import {useSavedPlans} from "@/hooks/useSavedPlans";
import ResidentAgenda from "./ResidentAgenda";
import {Bookmark} from "lucide-react";
export default function WeekendPlanner(){
 const city=useCityConfig(),{plans}=useSavedPlans(city.id),[when,setWhen]=useState<"weekend"|"week"|"today">("weekend"),[ready,setReady]=useState(false);
 useEffect(()=>setReady(true),[]);
 return <section aria-label="Weekend planner" className="min-w-0 rounded-xl border border-[#ded9cb] bg-[#fffdf8] p-2 sm:p-3">
  <h2 className="px-1 font-display text-xl font-bold text-brief-ink">Make it a weekend</h2>
  <div role="group" aria-label="Planning dates" className="my-2 grid grid-cols-3 gap-1">{([{key:"today",label:"Today"},{key:"weekend",label:"Weekend"},{key:"week",label:"7 days"}] as const).map(t=><button type="button" disabled={!ready} key={t.key} aria-pressed={when===t.key} onClick={()=>setWhen(t.key)} className={"min-h-11 rounded-md px-1 text-xs font-semibold "+(when===t.key?"bg-brief-selected text-brief-ink":"bg-white text-slate-600")}>{t.label}</button>)}</div>
  <ResidentAgenda mode={when}/>
  <Link to="/events?view=saved" className="flex min-h-11 items-center gap-2 rounded-md bg-brief-selected px-2 text-sm font-semibold text-brief-ink"><Bookmark className="h-4 w-4 shrink-0"/>My plans{plans.length?" ("+plans.length+")":""}</Link>
  <p className="mt-2 text-xs text-slate-600">Save things you might do. Confirm details with the organizer.</p>
 </section>
}
