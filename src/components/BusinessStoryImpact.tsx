import {useQuery} from "@tanstack/react-query";
import {supabase} from "@/integrations/supabase/client";
import {Card} from "@/components/ui/card";
import {Link} from "@/lib/router-compat";
import {businessStoryCampaign,businessStoryPath,businessStorySharePath,publicRecordId} from "@/lib/localSharing";
import {businessStoryImpact,type ImpactStory} from "@/lib/businessStoryImpact";
import {useState} from "react";
import {Button} from "@/components/ui/button";

export default function BusinessStoryImpact({stories}:{stories:ImpactStory[]}){
 const ids=stories.map(s=>s.id).filter(id=>publicRecordId(id)===id).sort();
 const [message,setMessage]=useState("");
 const query=useQuery({queryKey:["business-story-impact",ids],enabled:ids.length>0,staleTime:60_000,retry:false,queryFn:async()=>{
  const since=new Date(Date.now()-7*86400000).toISOString();
  const [events,signups]=await Promise.all([
   supabase.from("story_events").select("entity_id,session_id,event_type,metadata",{count:"exact"}).eq("entity_type","business_story").in("entity_id",ids).in("event_type",["detail_view","detail_read_complete"]).gte("occurred_at",since).order("occurred_at",{ascending:false}).limit(1000),
   supabase.from("subscribers").select("source",{count:"exact"}).is("city_id",null).in("source",ids.map(id=>"campaign:"+businessStoryCampaign(id))).gte("created_at",since).order("created_at",{ascending:false}).limit(1000),
  ]);
  if(events.error||signups.error)throw Error("Impact data unavailable");
  return {events:events.data||[],signups:signups.data||[],limited:(events.count??0)>1000||(signups.count??0)>1000};
 }});
 async function copy(id:string){try{await navigator.clipboard.writeText(new URL(businessStorySharePath(id),"https://lakegenevabrief.com").toString());setMessage("Share link copied. Nothing was sent.")}catch{setMessage("Copy unavailable; open the public story and use its share button.")}}
 const data=query.data,rows=data?businessStoryImpact(stories,data.events,data.signups):[];
 return <Card className="space-y-3 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Business story impact · 7 days</h2>{ids.length>0&&<Button size="sm" variant="outline" onClick={()=>void query.refetch()}>Refresh impact</Button>}</div>
 <p className="text-sm text-muted-foreground">See which published stories bring readers back from their shared links. Copy a link for a business to share voluntarily. No automated outreach.</p>
 {ids.length===0?<p className="text-sm">Publish a verified story to start measuring its impact.</p>:query.isError?<p role="alert" className="text-sm text-destructive">Impact data unavailable. Missing data is not zero.</p>:query.isPending?<p className="text-sm">Loading observed activity…</p>:<>{data?.limited&&<p className="text-xs text-amber-800">Limited to the most recent 1,000 matching records per dataset; counts may be incomplete.</p>}<div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left text-xs text-muted-foreground"><th className="py-2 pr-3">Story</th><th className="px-2 text-right">Browsers</th><th className="px-2 text-right">Tagged arrivals</th><th className="px-2 text-right">Tagged read signals</th><th className="px-2 text-right">Signup records</th><th className="pl-2">Share</th></tr></thead><tbody>{rows.map(row=><tr key={row.id} className="border-b"><td className="min-w-40 py-2 pr-3"><Link to={businessStoryPath(row.id)} className="font-semibold underline">{row.business_name}</Link><p className="text-xs text-muted-foreground">{row.headline}</p></td><td className="px-2 text-right tabular-nums">{row.browsers}</td><td className="px-2 text-right tabular-nums">{row.tagged}</td><td className="px-2 text-right tabular-nums">{row.reads}</td><td className="px-2 text-right tabular-nums">{row.signupRecords}</td><td className="pl-2"><Button variant="outline" size="sm" onClick={()=>void copy(row.id)} aria-label={"Copy share link for "+row.business_name}>Copy link</Button></td></tr>)}</tbody></table></div></>}
 {message&&<p role="status" className="text-xs">{message}</p>}
 <p className="text-xs text-muted-foreground">Lake Geneva pilot; up to the 100 stories loaded in the editorial desk. Browsers are not people. Tagged arrivals can come from anyone sharing a story, not necessarily its owner. Signup records reflect first-touch campaign source within a tab, not verified opt-ins or causal conversions. Public events may be incomplete or fabricated; use these directional signals for planning, not advertiser billing. No individual reading history is matched to email.</p></Card>
}
