import {useEffect,useState} from "react";
import {Compass,Check,ArrowRight} from "lucide-react";
import {Link} from "@/lib/router-compat";
import {useCityConfig} from "@/hooks/useCityConfig";
import {useLocalKeeps} from "@/hooks/useLocalKeeps";
import {passportStops} from "@/lib/communityTraditions";
export default function LocalPassport(){
 const city=useCityConfig(),{keeps,toggle}=useLocalKeeps(city.id),[ready,setReady]=useState(false),[error,setError]=useState("");
 useEffect(()=>setReady(true),[]);
 const stops=passportStops(city.id),count=stops.filter(s=>keeps.stamps.includes(s.id)).length;
 return <section id="local-passport" aria-label="Your local passport" className="mb-5 scroll-mt-24 rounded-xl border border-[#ded9cb] bg-[#fffdf8] p-4 sm:p-5">
  <div className="flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-display text-xl font-bold text-brief-ink"><Compass className="h-5 w-5 text-brief-secondary" aria-hidden="true"/>Your local passport</h2><span className="text-sm font-semibold tabular-nums text-brief-accent">{count}/{stops.length}</span></div>
  <p className="mt-2 text-sm text-slate-600">Make a little time for your hometown. Mark each experience when you do it.</p>
  <div role="progressbar" aria-label="Passport experiences completed" aria-valuemin={0} aria-valuemax={stops.length} aria-valuenow={count} className="mt-3 h-2 overflow-hidden rounded-full bg-[#e3ded2]"><div className="h-full rounded-full bg-brief-accent" style={{width:(100*count/stops.length)+"%"}}/></div>
  <ul className="mt-3 divide-y divide-[#e3ded2]">{stops.map(s=>{const done=keeps.stamps.includes(s.id);return <li key={s.id} className="flex items-center gap-2 py-2"><button type="button" disabled={!ready} aria-pressed={done} aria-label={(done?"Unmark: ":"Mark complete: ")+s.title} onClick={()=>{try{toggle("stamps",s.id);setError("")}catch{setError("Could not save your passport on this device.")}}} className={"flex h-11 w-11 shrink-0 items-center justify-center rounded-full border "+(done?"bg-brief-selected border-brief-accent text-brief-accent":"border-[#d6d1c5] bg-white text-slate-500")}>{done?<Check className="h-5 w-5" aria-hidden="true"/>:<span className="text-lg" aria-hidden="true">+</span>}</button><Link to={s.path} className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 text-sm font-medium text-brief-ink hover:underline">{s.title}<ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true"/></Link></li>})}</ul>
  {count===stops.length&&<p role="status" className="mt-2 text-sm font-semibold text-brief-accent">A little hometown adventure, complete!</p>}
  {error&&<p role="alert" className="text-xs text-amber-800">{error}</p>}
  <p className="mt-2 text-xs text-slate-600">Personal, self-marked experiences saved on this device. No location tracking, prizes or public ranking.</p>
  {city.id==="default"&&<Link to="/guides/lake-geneva-shore-path/passport" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent hover:underline">Explore the separate Shore Path passport →</Link>}
 </section>
}
