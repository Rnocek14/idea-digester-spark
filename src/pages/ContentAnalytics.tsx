import {useQuery} from "@tanstack/react-query";
import {supabase} from "@/integrations/supabase/client";
import {Card} from "@/components/ui/card";
import {readingMetrics} from "@/lib/audienceMetrics";

export default function ContentAnalytics(){
 const {data,isPending,isError,refetch}=useQuery({
  queryKey:["pilot-audience-health"],staleTime:60_000,
  queryFn:async()=>{
   const since=new Date(Date.now()-7*86400000).toISOString();
   const [active,newSignups,editions,events,pillars]=await Promise.all([
    supabase.from("subscribers").select("id",{count:"exact",head:true}).is("city_id",null).eq("status","active"),
    supabase.from("subscribers").select("id",{count:"exact",head:true}).is("city_id",null).gte("created_at",since),
    supabase.from("newsletters").select("edition_date,newsletter_type,status,sent_at,error_message").eq("city_id","default").order("edition_date",{ascending:false}).limit(30),
    supabase.from("story_events").select("session_id,occurred_at,path,event_type,entity_type").gte("occurred_at",since).order("occurred_at",{ascending:false}).limit(1000),
    supabase.from("content_pillar_metrics_7d").select("*"),
   ]);
   const failed=[active,newSignups,editions,events,pillars].find(r=>r.error);
   if(failed?.error)throw failed.error;
   return {active:active.count,newSignups:newSignups.count,editions:editions.data||[],metrics:readingMetrics(events.data||[]),limited:(events.data||[]).length>=1000,pillars:pillars.data||[]};
  },
 });
 const metrics=data?.metrics;
 const lastWeekly=data?.editions.find(e=>e.newsletter_type==="weekend"&&e.status==="sent"&&e.sent_at);
 const lastDaily=data?.editions.find(e=>e.newsletter_type==="daily"&&e.status==="sent"&&e.sent_at);
 const recent=data?.editions[0];
 const items=[
  ["Active subscribers",data?.active,"Current legacy Lake Geneva email audience"],
  ["New signup records · 7d",data?.newSignups,"Includes subsequent unsubscribes"],
  ["Observed browsers · 7d",metrics?.browsers,"Not individual people or all traffic"],
  ["Returning browsers · 7d",metrics?.returningPct==null?null:metrics.returningPct+"%","Activity on two or more Central Time dates"],
  ["Browsers with completed-read events",metrics?.engaged,"Reading signal, not proof of attention"],
  ["Daily question participants",metrics?.question,"Observed browser IDs with an answer click"],
 ] as const;
 return <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
  <header className="flex items-start justify-between gap-3"><div><h1 className="text-2xl font-semibold">Audience health</h1><p className="mt-1 text-sm text-slate-600">Lake Geneva pilot · measured activity and email readiness</p></div><button type="button" onClick={()=>void refetch()} className="min-h-10 rounded-md border px-3 text-sm">Refresh</button></header>
  {isError&&<p role="alert" className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm">Audience data could not be loaded. Retry rather than treating missing data as zero.</p>}
  {data?.limited&&<p className="text-sm text-amber-800">Reading metrics are limited to the most recent 1,000 events in the seven-day window. They are not full-window totals.</p>}
  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.map(([label,value,note])=><Card key={label} className="p-4"><p className="text-sm text-slate-600">{label}</p><p className="mt-2 text-3xl font-semibold tabular-nums">{isPending?"…":value??"—"}</p><p className="mt-2 text-xs text-slate-500">{note}</p></Card>)}</div>
  <Card className="space-y-3 p-5"><h2 className="font-semibold">Newsletter readiness</h2><div className="grid gap-3 sm:grid-cols-3"><div><p className="text-xs text-slate-500">Last recorded weekly send (recent 30 editions)</p><p className="font-medium">{lastWeekly?.edition_date||"Not in recent history"}</p></div><div><p className="text-xs text-slate-500">Last recorded daily send (recent 30 editions)</p><p className="font-medium">{lastDaily?.edition_date||"Not in recent history"}</p></div><div><p className="text-xs text-slate-500">Newest edition</p><p className="font-medium">{recent?recent.edition_date+" · "+recent.status:"—"}</p></div></div><p className="text-xs text-slate-600">A sent status is not proof of inbox delivery. Daily sending requires separate opt-in and enablement.</p></Card>
  <Card className="p-5"><h2 className="mb-3 font-semibold">Content engagement · 7 days</h2><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left text-xs text-slate-500"><th className="py-2">Pillar</th><th className="text-right">Impressions</th><th className="text-right">Clicks</th><th className="text-right">Detail views</th></tr></thead><tbody>{(data?.pillars||[]).map((row,i)=><tr key={row.pillar||i} className="border-b"><td className="py-2 capitalize">{row.pillar}</td><td className="text-right tabular-nums">{row.impressions}</td><td className="text-right tabular-nums">{row.homepage_clicks}</td><td className="text-right tabular-nums">{row.detail_views}</td></tr>)}</tbody></table></div><p className="mt-3 text-xs text-slate-500">Multiple events from one browser are possible. These are directional, unaudited signals, not advertiser billing metrics.</p></Card>
 </main>;
}
