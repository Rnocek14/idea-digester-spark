import {useState,useEffect} from "react";
import {useQuery} from "@tanstack/react-query";
import {Pin,CalendarDays,ArrowRight} from "lucide-react";
import {Link} from "@/lib/router-compat";
import {useCityConfig} from "@/hooks/useCityConfig";
import {useDiscoveryEvents} from "@/hooks/useDiscoveryEvents";
import {supabase} from "@/integrations/supabase/client";
import {matchesTopic} from "@/lib/discoveryFilters";
import {eventGuide,eventPath} from "@/lib/eventGuide";
import {NOTICE_TYPES,noticeType,noticeTypeFromSlug,noticeCutoff,isCurrentNotice} from "@/lib/neighborhoodNotices";
export default function NeighborhoodBoard(){
 const city=useCityConfig(),events=useDiscoveryEvents(),[filter,setFilter]=useState("all"),[now,setNow]=useState(()=>new Date());
 useEffect(()=>{const sync=()=>setNow(new Date());sync();const id=window.setInterval(sync,60000);return()=>window.clearInterval(id)},[]);
 const notices=useQuery({
  queryKey:["neighborhood-board",city.id,events.today],
  queryFn:async()=>{
   const stamp=new Date();
   const {data,error}=await supabase.from("community_posts").select("id,slug,title,body_md,published_at")
    .eq("city_id",city.id).eq("status","published").eq("category","neighbor_notes").like("slug","notice-%")
    .gt("published_at",noticeCutoff(stamp)).lte("published_at",stamp.toISOString()).order("published_at",{ascending:false}).limit(40);
   if(error)throw error;return (data||[]).filter(p=>isCurrentNotice(p,stamp));
  },staleTime:60000,retry:1,
 });
 const visible=(notices.data||[]).filter(p=>isCurrentNotice(p,now)&&(filter==="all"||noticeTypeFromSlug(p.slug)?.key===filter));
 const communityEvents=(events.data||[]).filter(e=>matchesTopic(e,"community")).slice(0,3);
 return <section id="neighborhood-board" aria-label="Neighborhood bulletin board" className="mb-5 scroll-mt-24 rounded-xl border border-[#ded9cb] bg-[#fffdf8] p-4 sm:p-5">
  <h2 className="flex items-center gap-2 font-display text-xl font-bold text-brief-ink"><Pin className="h-5 w-5 shrink-0 text-[#9b5948]" aria-hidden="true"/>The neighborhood bulletin board</h2>
  <p className="mt-1 text-sm text-slate-600">Practical local notices and community gatherings. Reviewed before publication; notices leave this board after 14 days.</p>
  <label className="mt-3 block text-sm font-medium text-brief-ink">Browse notices<select aria-label="Browse notices" value={filter} onChange={e=>setFilter(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-[#ded9cb] bg-white px-3 text-sm"><option value="all">All notices</option>{NOTICE_TYPES.map(t=><option key={t.key} value={t.key}>{t.label}</option>)}</select></label>
  {notices.isPending?<p role="status" className="mt-3 text-sm text-slate-600">Checking the bulletin board…</p>:notices.isError?<p role="status" className="mt-3 text-sm text-slate-600">Notices temporarily unavailable. <button type="button" className="min-h-11 underline" onClick={()=>void notices.refetch()}>Try again</button></p>:visible.length?<ul className="mt-3 divide-y divide-[#e3ded2]">{visible.map(p=><li key={p.id} className="py-3"><p className="text-xs font-semibold text-[#9b5948]">{noticeTypeFromSlug(p.slug)?.label}</p><h3 className="mt-1 font-display text-lg font-semibold text-brief-ink break-words">{p.title}</h3><p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">{p.body_md}</p><p className="mt-2 text-xs text-slate-600">Posted {p.published_at?.slice(0,10)} · Confirm details with the organizer.</p></li>)}</ul>:<p className="mt-3 rounded-lg bg-brief-selected p-3 text-sm text-slate-700">No current {noticeType(filter)?.label.toLowerCase()||"notices"} listed. {city.id==="default"?"Have something useful to share?":"Browse the community calendar below."}</p>}
  {city.id==="default"&&<Link to="/submit?kind=tip&topic=notice" className="mt-3 inline-flex min-h-11 items-center rounded-md bg-brief-accent px-3 text-sm font-semibold text-white">Share a neighborhood notice</Link>}
  {filter==="all"&&<div className="mt-4 border-t border-[#e3ded2] pt-3"><h3 className="flex items-center gap-2 font-display text-lg font-semibold text-brief-ink"><CalendarDays className="h-4 w-4"/>Community calendar</h3>{events.isPending?<p className="mt-2 text-sm text-slate-600">Checking gatherings…</p>:events.isError?<p className="mt-2 text-sm text-slate-600">Calendar temporarily unavailable.</p>:communityEvents.length?<ul className="mt-2 divide-y divide-[#e3ded2]">{communityEvents.map(e=>{const g=eventGuide(e);return <li key={e.id}><Link to={eventPath(e.id)} className="flex min-h-11 items-center justify-between gap-2 py-2 text-sm text-brief-ink hover:underline"><span className="min-w-0 break-words"><span className="block text-xs text-slate-600">{g.date}</span>{g.title}</span><ArrowRight className="h-4 w-4 shrink-0"/></Link></li>})}</ul>:<p className="mt-2 text-sm text-slate-600">No community gatherings listed right now.</p>}<Link to="/events?category=community" className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent hover:underline">All community events →</Link></div>}
 </section>
}
