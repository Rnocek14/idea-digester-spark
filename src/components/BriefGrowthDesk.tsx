import BriefNetworkControl from "@/components/BriefNetworkControl";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { briefDate } from "@/lib/briefEditorial";
import { CAMPAIGN_TARGETS, DAILY_GROWTH_TASKS, campaignUrl, validCampaign, growthDrafts, campaignCounts, completedTasks } from "@/lib/briefCampaigns";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Copy, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";

function DailyChecklist({ date }: { date: string }) {
  const key = "brief:growth-checklist:" + date;
  const [done,setDone] = useState<string[]>([]);
  const [loaded,setLoaded] = useState(false);
  useEffect(() => {
    try { setDone(completedTasks(localStorage.getItem(key))); } catch {}
    setLoaded(true);
  }, [key]);
  function toggle(id: string) {
    const next = done.includes(id) ? done.filter(x => x !== id) : [...done,id];
    setDone(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
  }
  return <Card className="p-4 space-y-3">
    <div className="flex flex-wrap justify-between items-center gap-2">
      <h2 className="font-semibold">Today's growth routine</h2>
      <span className="text-sm text-slate-600">{done.length}/{DAILY_GROWTH_TASKS.length} · 35 minutes</span>
    </div>
    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
      <div className="h-full bg-slate-800 transition-all" style={{width: done.length/DAILY_GROWTH_TASKS.length*100+"%"}}/>
    </div>
    {DAILY_GROWTH_TASKS.map(task => <div key={task.id} className="flex items-center gap-3 border-b border-slate-100 pb-2 last:border-0">
      <label className="flex min-w-0 flex-1 items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-slate-900" checked={done.includes(task.id)} disabled={!loaded} onChange={() => toggle(task.id)}/>
        <span className={done.includes(task.id) ? "line-through text-slate-500" : ""}>{task.label}</span>
      </label>
      <span className="text-xs text-slate-500 shrink-0">{task.minutes}m</span>
      <Link to={task.path} aria-label={"Open " + task.label} className="flex h-9 w-9 shrink-0 items-center justify-center rounded border"><ArrowUpRight className="h-4 w-4"/></Link>
    </div>)}
    <p className="text-xs text-slate-500">Saved on this device for the Central Time date. Checking a task never sends or posts anything.</p>
  </Card>;
}

export default function BriefGrowthDesk() {
  const [date,setDate] = useState(() => briefDate("default"));
  useEffect(() => {
    const sync = () => setDate(briefDate("default"));
    sync();
    const timer = setInterval(sync, 60000);
    return () => clearInterval(timer);
  }, []);
  const [target,setTarget] = useState<string>("/#subscribe");
  const [code,setCode] = useState("local-partner");
  const url = validCampaign(code) ? campaignUrl(target,code) : null;
  const copy = async (value: string) => {
    try { await navigator.clipboard.writeText(value); toast.success("Copied"); }
    catch { toast.error("Copy unavailable. Select and copy the text manually."); }
  };
  const { data,isError,isPending,refetch } = useQuery({
    queryKey:["brief-growth-desk",date], staleTime:60000,
    queryFn:async () => {
      const since = new Date(Date.now()-7*86400000).toISOString();
      const [active,signups,sources,leads,sponsors,posts,weekly] = await Promise.all([
        supabase.from("subscribers").select("id",{count:"exact",head:true}).eq("status","active").is("city_id",null),
        supabase.from("subscribers").select("id",{count:"exact",head:true}).is("city_id",null).gte("created_at",since),
        supabase.from("subscribers").select("source",{count:"exact"}).is("city_id",null).eq("status","active").order("created_at",{ascending:false}).limit(1000),
        supabase.from("advertiser_leads").select("id",{count:"exact",head:true}).in("status",["new","contacted","interested"]),
        supabase.from("sponsors").select("id",{count:"exact",head:true}).eq("status","active"),
        supabase.from("post_queue").select("platform,status",{count:"exact"}).gte("created_at",since).order("created_at",{ascending:false}).limit(1000),
        supabase.from("newsletters").select("edition_date,status,sent_at").eq("city_id","default").eq("newsletter_type","weekend").order("edition_date",{ascending:false}).limit(1).maybeSingle(),
      ]);
      const failed=[active,signups,sources,leads,sponsors,posts,weekly].find(r=>r.error);
      if (failed?.error) throw failed.error;
      const social=posts.data||[];
      return {
        active:active.count,signups:signups.count,leads:leads.count,sponsors:sponsors.count,weekly:weekly.data,
        sources:campaignCounts(sources.data||[]),sourcesLimited:(sources.count??0)>1000,
        social:{sent:social.filter(p=>p.status==="sent").length,simulated:social.filter(p=>p.status==="simulated").length,failed:social.filter(p=>p.status==="failed").length},
        socialLimited:(posts.count??0)>1000,
      };
    },
  });
  const progress = Math.min(100,(data?.active??0)/10);
  return <section className="space-y-4" aria-label="Growth desk">
    <div className="flex flex-wrap justify-between items-start gap-2">
      <div><p className="text-xs uppercase tracking-widest text-slate-500">Lake Geneva pilot</p><h1 className="text-2xl sm:text-3xl font-bold">Today's growth desk</h1><p className="text-sm text-slate-600">{date} · One local relationship at a time.</p></div>
      <Button variant="outline" size="sm" onClick={()=>void refetch()}>Refresh numbers</Button>
    </div>
    {isError&&<p role="alert" className="rounded border border-amber-300 bg-amber-50 p-3 text-sm">Growth metrics unavailable. The checklist and drafts are still usable.</p>}
    <BriefNetworkControl/>
    <Card className="p-4 space-y-3">
      <div className="flex justify-between items-baseline gap-2"><h2 className="font-semibold">Road to 1,000 subscribers</h2><span className="text-xl font-semibold tabular-nums">{isPending?"…":data?.active??"—"}<span className="text-sm font-normal text-slate-500"> / 1,000</span></span></div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-blue-800" style={{width:progress+"%"}}/></div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[[data?.signups,"New signup records · 7d"],[data?.leads,"Open advertiser leads"],[data?.sponsors,"Active sponsor records"],[data?.weekly?.status,"Newest weekly edition"]].map(([value,label])=><div key={String(label)}><p className="text-lg font-semibold tabular-nums capitalize">{value??"—"}</p><p className="text-xs text-slate-500">{label}</p></div>)}
      </div>
      <p className="text-xs text-slate-500">Targets are goals, not forecasts. Active sponsor records do not establish paid revenue.</p>
    </Card>
    <div className="grid gap-4 xl:grid-cols-2">
      <DailyChecklist key={date} date={date}/>
      <Card className="p-4 space-y-3">
        <h2 className="font-semibold">Campaign link builder</h2>
        <p className="text-sm text-slate-600">Give each partner or channel a separate link. The first valid campaign in a browser tab is recorded with a new signup.</p>
        <label className="block text-xs font-medium">Destination<select value={target} onChange={e=>setTarget(e.target.value)} className="mt-1 w-full rounded-md border bg-background p-2 text-sm">{CAMPAIGN_TARGETS.map(t=><option key={t.path} value={t.path}>{t.label}</option>)}</select></label>
        <label className="block text-xs font-medium">Campaign code<Input value={code} onChange={e=>setCode(e.target.value)} maxLength={48} className="mt-1" placeholder="library-partner"/></label>
        {!url&&<p className="text-xs text-red-700">Use lowercase letters, numbers and hyphens only. No personal information.</p>}
        <Input readOnly value={url||""} aria-label="Campaign link"/>
        <Button variant="outline" disabled={!url} onClick={()=>url&&void copy(url)}><Copy className="mr-2 h-4 w-4"/>Copy campaign link</Button>
        <div className="border-t pt-3">
          <h3 className="text-sm font-medium mb-2">Active subscribers by recorded source</h3>
          {data?.sourcesLimited&&<p className="text-xs text-amber-800">Showing the latest 1,000 active records only.</p>}
          {data?.sources.map(row=><div key={row.source} className="flex justify-between gap-2 text-xs py-1"><span className="break-all">{row.source}</span><span className="tabular-nums">{row.count}</span></div>)}
          {data&&!data.sources.length&&<p className="text-xs text-slate-500">No active records yet.</p>}
        </div>
      </Card>
    </div>
    <Card className="p-4 space-y-3">
      <div><h2 className="font-semibold">Ready-to-review social drafts</h2><p className="text-sm text-slate-600">Check the linked page, copy a draft, and post from the real account. Use only photos we own or have permission to publish.</p></div>
      <div className="grid gap-3 lg:grid-cols-3">{growthDrafts(date).map(d=><div key={d.id} className="min-w-0 rounded border p-3 space-y-2"><p className="font-medium text-sm">{d.title}</p><p className="text-xs text-slate-500">{d.channel}</p><p className="whitespace-pre-wrap break-words text-sm">{d.copy}</p><Button size="sm" variant="outline" onClick={()=>void copy(d.copy)}><Copy className="mr-1 h-3.5 w-3.5"/>Copy draft</Button></div>)}</div>
      <p className="text-xs text-slate-500">Recorded social queue activity for rows created in the last 7 days: {data?data.social.sent+" sent · "+data.social.simulated+" simulated · "+data.social.failed+" failed":"unavailable"}. {data?.socialLimited?"Latest 1,000 rows only. ":""}Simulated is not published; a queue status is not independent platform verification.</p>
    </Card>
    <Card className="p-4 space-y-3"><h2 className="font-semibold">Local partnership sprint</h2><p className="text-sm text-slate-600">First conversations: library (community resources), chamber (business introductions), museum (local history review), and independent businesses with events to share. No paid links or promises of reach. Record genuine contacts in Leads.</p>
      <div className="flex flex-wrap gap-2"><Button asChild variant="outline" size="sm"><Link to="/dashboard/leads">Open leads</Link></Button><Button asChild variant="outline" size="sm"><Link to="/dashboard/sponsors">Sponsors</Link></Button><Button asChild variant="outline" size="sm"><Link to="/advertise">Public partner offer</Link></Button></div>
      <p className="text-xs text-slate-500">Weekly: review the upcoming weekend edition and delivery readiness; review attribution; follow up once with interested businesses.</p>
    </Card>
  </section>;
}
