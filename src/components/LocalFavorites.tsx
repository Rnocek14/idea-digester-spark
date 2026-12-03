import {useQuery} from "@tanstack/react-query";
import {Heart,ArrowRight} from "lucide-react";
import {Link} from "@/lib/router-compat";
import {useCityConfig} from "@/hooks/useCityConfig";
import {useLocalPlaces} from "@/hooks/useLocalPlaces";
import {useLocalKeeps} from "@/hooks/useLocalKeeps";
import {supabase} from "@/integrations/supabase/client";
import {localRecordPath} from "@/lib/localSharing";
import {dailyPick} from "@/lib/townExperience";
import {briefDate} from "@/lib/briefEditorial";
import FavoritePlaceButton from "./FavoritePlaceButton";
export default function LocalFavorites(){
 const city=useCityConfig(),{keeps}=useLocalKeeps(city.id),date=briefDate(city.id);
 const places=useLocalPlaces(keeps.places.length>0);
 const notes=useQuery({
  queryKey:["local-favorite-notes",city.id,date],
  queryFn:async()=>{
   const {data,error}=await supabase.from("community_submissions").select("id,subject_name,body,submitter_name").eq("city_id",city.id).eq("kind","local_love").eq("category","places").in("status",["approved","published"]).order("id").limit(50);
   if(error)throw error;return data||[];
  },staleTime:300000,retry:1,
 });
 const note=dailyPick(notes.data||[],date);
 const favorites=(places.data||[]).filter(p=>keeps.places.includes(p.id));
 return <section id="local-favorites" aria-label="Local favorites" className="mb-5 scroll-mt-24 rounded-xl border border-[#ded9cb] bg-[#fffdf8] p-4 sm:p-5">
  <h2 className="flex items-center gap-2 font-display text-xl font-bold text-brief-ink"><Heart className="h-5 w-5 text-[#9b5948]" aria-hidden="true"/>Local favorites</h2>
  <p className="mt-1 text-sm text-slate-600">A recommendation worth reading, and a little collection of your own.</p>
  {note?<div className="mt-3 border-l-2 border-[#bd8c77] pl-3"><p className="text-xs font-semibold text-[#9b5948]">Local Love · Places</p><Link to={localRecordPath("note",note.id)} className="mt-1 block font-display text-lg font-semibold text-brief-ink hover:underline">{note.subject_name||"A local place worth celebrating"}</Link><p className="mt-1 line-clamp-3 text-sm leading-relaxed text-slate-700">{note.body}</p><p className="mt-1 text-xs text-slate-600">— {note.submitter_name||"A neighbor"}</p><Link to={localRecordPath("note",note.id)} className="inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent">Read the note →</Link></div>:<p className="mt-3 text-sm text-slate-600">{notes.isPending?"Looking for local recommendations…":notes.isError?"Recommendations temporarily unavailable.":"Have a local favorite? Tell us why."}</p>}
  <div className="mt-3 border-t border-[#e3ded2] pt-3"><h3 className="font-display text-lg font-semibold text-brief-ink">My favorite places</h3>
   {!keeps.places.length?<p className="mt-1 text-sm text-slate-600">Save places in the directory to find them again here.</p>:places.isPending?<p className="text-sm text-slate-600">Checking saved places…</p>:places.isError?<p className="text-sm text-slate-600">Couldn't refresh your places. Your saved choices are still on this device.</p>:<ul className="mt-2 space-y-2">
    {favorites.map(p=><li key={p.id} className="rounded-lg border border-[#e3ded2] bg-white p-3"><Link to={localRecordPath("place",p.id)} className="block font-semibold text-brief-ink hover:underline">{p.name}</Link><p className="mb-2 text-xs text-slate-600">{p.address||p.category}</p><FavoritePlaceButton cityId={city.id} id={p.id} name={p.name}/></li>)}
    {keeps.places.filter(id=>!favorites.some(p=>p.id===id)).map(id=><li key={id} className="rounded border p-3 text-sm text-slate-600">Saved listing unavailable.<FavoritePlaceButton cityId={city.id} id={id} name="Unavailable listing"/></li>)}
   </ul>}
   <p className="mt-2 text-xs text-slate-600">Favorites stay on this device. They are not public votes or rankings.</p>
   <div className="mt-2 flex flex-wrap gap-x-4"><Link to="/directory" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brief-accent">Find local places <ArrowRight className="h-4 w-4"/></Link><Link to="/submit?kind=local_love" className="inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent">Recommend a favorite →</Link></div>
  </div>
 </section>
}
