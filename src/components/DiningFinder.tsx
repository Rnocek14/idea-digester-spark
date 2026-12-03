import { localRecordPath } from "@/lib/localSharing";
import {useState} from "react";
import {Link} from "@/lib/router-compat";
import {Search,ArrowRight,MapPin} from "lucide-react";
import {useLocalPlaces} from "@/hooks/useLocalPlaces";
import {diningMatches} from "@/lib/residentFlow";
import {DINING_EXAMPLES,placeTypeLabels} from "@/lib/placeCategories";
import {useCityConfig} from "@/hooks/useCityConfig";

export default function DiningFinder(){
 const city=useCityConfig(),places=useLocalPlaces(),[query,setQuery]=useState(""),[showAll,setShowAll]=useState(false);
 const rows=diningMatches(places.data || [],query),visible=showAll?rows:rows.slice(0,6);
 return <section aria-label="Find somewhere to eat" className="mb-6 rounded-xl border border-[#ded9cb] bg-[#fffdf8] p-4 sm:p-5">
  <div className="flex flex-wrap items-center justify-between gap-2">
   <h2 className="font-display text-2xl font-bold text-brief-ink">Find somewhere to eat</h2>
   <Link to="/directory?category=dining" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brief-accent hover:underline">Dining directory <ArrowRight className="h-4 w-4"/></Link>
  </div>
  <p className="mb-3 text-sm text-slate-600">Explore listed local restaurants, cafes and food businesses. Check individual places for current hours.</p>
  <label className="flex min-h-12 items-center gap-2 rounded-lg border border-[#d6d1c5] bg-white px-3 focus-within:ring-2 focus-within:ring-brief-ring">
   <Search className="h-5 w-5 shrink-0 text-brief-secondary" aria-hidden="true"/><span className="sr-only">Search places to eat</span>
   <input type="search" maxLength={100} value={query} onChange={e=>{setQuery(e.target.value);setShowAll(false)}} placeholder="Restaurant, cafe or location" className="min-h-12 min-w-0 flex-1 bg-transparent text-base outline-none"/>
  </label>
  {!places.isPending&&!places.isError&&<div role="group" aria-label="Try a dining search" className="mt-2 flex flex-wrap gap-1.5">
    {DINING_EXAMPLES.filter(example=>diningMatches(places.data||[],example).length>0).map(example=><button key={example} type="button" aria-pressed={query.toLowerCase()===example.toLowerCase()} onClick={()=>{setQuery(query.toLowerCase()===example.toLowerCase()?"":example);setShowAll(false)}} className={"min-h-11 rounded-full border px-3 text-xs font-semibold "+(query.toLowerCase()===example.toLowerCase()?"bg-brief-selected border-brief-accent text-brief-ink":"bg-white border-[#ded9cb] text-brief-accent")}>{example}</button>)}
  </div>}
  {places.isPending?<p role="status" className="mt-3 text-sm text-slate-600">Checking local dining listings…</p>:places.isError?<p role="status" className="mt-3 text-sm text-slate-600">Dining listings are temporarily unavailable. <button type="button" className="min-h-11 underline" onClick={()=>void places.refetch()}>Try again</button></p>:rows.length?<><p role="status" className="mt-3 text-xs text-slate-600">{rows.length} listed {rows.length===1?"place":"places"}</p><ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
   {visible.map(p=><li key={p.id}><Link to={localRecordPath("place",p.id)} className="flex min-h-16 items-center gap-2 rounded-lg border border-[#e3ded2] bg-white p-3 hover:border-brief-outline">
    <div className="min-w-0 flex-1"><p className="font-display text-base font-semibold leading-snug text-brief-ink break-words">{p.name}</p>{placeTypeLabels(p.categories).length>0&&<p className="mt-1 text-xs text-brief-accent">{placeTypeLabels(p.categories).join(" · ")}</p>}{p.address&&<p className="mt-1 flex items-start gap-1 text-xs text-slate-600"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true"/><span className="break-words">{p.address}</span></p>}</div><ArrowRight className="h-4 w-4 shrink-0 text-brief-secondary" aria-hidden="true"/>
   </Link></li>)}</ul>
   {rows.length>6&&<button type="button" className="mt-3 min-h-11 text-sm font-semibold text-brief-accent underline" onClick={()=>setShowAll(x=>!x)}>{showAll?"Show fewer places":"Show all "+rows.length+" places"}</button>}
  </>:<div className="mt-3 text-sm text-slate-600">{query?"No matching dining places in our directory. Try another search.":"No dining places are listed in this edition yet."} <Link to={city.id==="default"?"/submit?kind=tip&topic=directory":"/submit?kind=tip"} className="font-semibold text-brief-accent underline">Suggest a local place.</Link></div>}
 </section>;
}
