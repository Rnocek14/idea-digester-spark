import { useQuery,useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

type Draft={id:string;city_id:string;kind:string;headline:string;copy_text:string;target_url:string;expires_at:string;provenance_url:string|null};
type Status={mode:string;configured_markets:number;enabled_markets:number;due_markets:number;review_count:number;drafted_24h:number;exceptions_count:number;exceptions:{city_id:string;last_error:string;last_status:string;next_run_at:string}[];drafts:Draft[]};
type FacebookStatus={enabled:boolean;configured_channels:number;eligible_channels:number;accepted_7d:number;uncertain:number;paused_channels:number;exceptions:{city_id:string;last_error:string|null}[]};
type AudienceStatus={requests_enabled:boolean;daily_max:number;reserved_24h:number;requests_7d:number;provider_accepted_7d:number;unresolved_7d:number;confirmed_7d:number;confirmed_active:number;legacy_active:number;sources_7d:{source:string;count:number}[]};
async function control(action:"status"|"plan_due"):Promise<{status:Status;run?:{processed:number;drafts_created:number;exceptions:number}|null;facebook?:FacebookStatus|null;audience?:AudienceStatus|null}>{
 const {data,error}=await supabase.functions.invoke("brief-growth-control",{body:{action}});
 if(error||!data?.ok||!data.status)throw Error("Growth engine is not available");
 return data;
}
export default function BriefNetworkControl(){
 const query=useQuery({queryKey:["brief-network-control"],queryFn:()=>control("status"),retry:false,staleTime:30000,refetchInterval:60000});
 const planner=useMutation({mutationFn:()=>control("plan_due"),onSuccess:result=>{
   toast.success((result.run?.drafts_created??0)+" new review drafts prepared");
   void query.refetch();
 },onError:()=>toast.error("Unable to plan due markets.")});
 const s=query.data?.status;
 const facebook=query.data?.facebook;
 const audience=query.data?.audience;
 return <Card className="p-4 sm:p-5 space-y-4">
   <div className="flex flex-wrap items-start justify-between gap-3">
     <div><p className="text-xs uppercase tracking-widest text-slate-500">Brief Network</p><h2 className="text-xl font-semibold">Autonomous growth control</h2><p className="text-sm text-slate-600">City-scoped preparation · one queue · review only</p></div>
     <div className="flex gap-2 flex-wrap"><Button variant="outline" size="sm" onClick={()=>void query.refetch()}>Refresh</Button><Button size="sm" disabled={!s||!s.enabled_markets||planner.isPending} onClick={()=>planner.mutate()}>{planner.isPending?"Planning…":"Plan due markets"}</Button></div>
   </div>
   {query.isPending&&<p className="text-sm text-slate-500">Checking growth engine…</p>}
   {query.isError&&<p role="status" className="text-sm text-amber-800">Growth engine unavailable or not installed. No automated campaigns have been confirmed by this panel.</p>}
   {s&&<>
     <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
       {[[s.configured_markets,"Configured markets"],[s.enabled_markets,"Enabled markets"],[s.due_markets,"Due markets"],[s.drafted_24h,"Drafts · 24h"],[s.review_count,"Awaiting review"],[s.exceptions_count,"Market exceptions"]].map(([value,label])=><div key={String(label)} className="rounded border p-3"><p className="text-2xl font-semibold tabular-nums">{value}</p><p className="text-xs text-slate-500">{label}</p></div>)}
     </div>
     {!s.enabled_markets&&<p className="text-sm text-slate-600">No markets enabled. The pilot must be explicitly activated after verification.</p>}
     {s.exceptions.length>0&&<div className="space-y-2"><h3 className="font-medium text-sm">Exceptions requiring review</h3>{s.exceptions.map(e=><div key={e.city_id} className="rounded border p-3 text-sm"><strong>{e.city_id}</strong> · {e.last_status}<p className="text-xs text-slate-600">{e.last_error||"Review market settings"}</p></div>)}</div>}
     <div className="space-y-2"><h3 className="font-medium text-sm">Latest review drafts (up to 20)</h3>
       {!s.drafts.length&&<p className="text-sm text-slate-500">No current drafts to review.</p>}
       {s.drafts.map(d=><div key={d.id} className="rounded border p-3 space-y-2">
         <p className="text-xs uppercase text-slate-500">{d.city_id} · {d.kind.replaceAll("_"," ")} · review required</p>
         <p className="font-medium">{d.headline}</p><p className="text-sm whitespace-pre-wrap break-words">{d.copy_text}</p>
         <div className="flex gap-3 flex-wrap text-xs"><a href={d.target_url} target="_blank" rel="noopener noreferrer" className="underline">Review public link</a>{d.provenance_url?.startsWith("https://")&&<a href={d.provenance_url} target="_blank" rel="noopener noreferrer" className="underline">Review organizer source</a>}<Button variant="outline" size="sm" onClick={()=>void navigator.clipboard.writeText(d.copy_text).then(()=>toast.success("Draft copied")).catch(()=>toast.error("Copy unavailable"))}>Copy draft</Button></div>
       </div>)}
     </div>
   </>}
   <div className="border-t pt-3 space-y-3"><h3 className="font-medium text-sm">Confirmed audience · Lake Geneva pilot</h3>
     {!audience?<p className="text-sm text-slate-500">Confirmation metrics unavailable or not installed.</p>:<>
      <p className="text-sm font-medium">{audience.requests_enabled?"Signup request gate enabled":"Signup request gate paused"}</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[[audience.confirmed_active,"Confirmed active"],[audience.legacy_active,"Legacy active"],[audience.requests_7d,"Requests · 7d"],[audience.confirmed_7d,"Confirmed · 7d"],[audience.provider_accepted_7d,"Confirmation emails accepted · 7d"],[audience.unresolved_7d,"Unresolved emails · 7d"],[audience.reserved_24h+" / "+audience.daily_max,"Rolling send cap"]].map(([value,label])=><div key={String(label)} className="rounded border p-2"><p className="font-semibold tabular-nums">{value}</p><p className="text-xs text-slate-500">{label}</p></div>)}
      </div>
      <p className="text-xs text-slate-500">Legacy records are not counted as confirmed. Requests and confirmations in the last seven days are independent time windows, not a conversion rate.</p>
      <h4 className="text-xs font-medium">Confirmed subscriptions by source · 7d (top 20)</h4>
      {audience.sources_7d.length?audience.sources_7d.map(row=><div key={row.source} className="flex justify-between gap-2 text-xs"><span className="break-all">{row.source}</span><span>{row.count}</span></div>):<p className="text-xs text-slate-500">No confirmed source records.</p>}
     </>}
   </div>
   <div className="border-t pt-3 space-y-2"><h3 className="font-medium text-sm">Facebook delivery</h3>
     {!facebook?<p className="text-sm text-slate-500">Delivery status unavailable or not installed.</p>:<>
       <p className="text-sm font-medium">{facebook.enabled?"Global delivery gate enabled":"Globally paused"}</p>
       <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
         {[[facebook.configured_channels,"Configured Pages"],[facebook.accepted_7d,"Provider acceptances · 7d"],[facebook.paused_channels,"Paused Pages"],[facebook.uncertain,"Unresolved attempts"]].map(([value,label])=><div key={String(label)} className="rounded border p-2"><p className="font-semibold tabular-nums">{value}</p><p className="text-xs text-slate-500">{label}</p></div>)}
       </div>
       {facebook.exceptions.map(e=><p key={e.city_id} className="text-xs text-amber-800">{e.city_id} · {e.last_error||"Review required"}</p>)}
     </>}
   </div>
   <p className="text-xs text-slate-500">The planner itself only prepares drafts. The separately gated Facebook worker can deliver weekly calendar invitations after verified activation. No outreach, advertiser charges or ad spend are implemented here.</p>
 </Card>;
}
