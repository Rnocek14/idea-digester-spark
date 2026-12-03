import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {supabase} from "@/integrations/supabase/client";
import {Card,CardContent,CardHeader,CardTitle} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
type RegistryRow={id:string;name:string;url:string;status:string;last_successful_fetch_at:string|null};
type Candidate={key:string;name:string;url:string;registered:RegistryRow[]};
type Unresolved={name:string;reason:string;registered:RegistryRow[]};
type Registry={candidates:Candidate[];unresolved:Unresolved[];unmatched:RegistryRow[]};
type Result={key:string;status:string;httpStatus:number|null;checkedAt:string;identityMatch:boolean;locationMatch:boolean;truncated:boolean};
const labels:Record<string,string>={reachable:"Page reached; identity hints present",identity_missing:"Page reached; identity needs review",blocked:"Access blocked or challenge page",redirect_review:"Redirect needs review",http_error:"HTTP error",not_html:"Not an HTML page",empty:"No usable page text",timeout:"Timed out",network_error:"Network or DNS failure"};
const RegistryRows=({rows}:{rows:RegistryRow[]})=><div className="text-xs text-muted-foreground space-y-1">{!rows.length?<p>No registry row yet</p>:rows.map(r=><p className="break-all" key={r.id}>{r.status} · {r.url}{r.last_successful_fetch_at?" · recorded success":" · no recorded success"}</p>)}</div>;
export default function RestaurantSourceRecovery(){
 const registry=useQuery({queryKey:["restaurant-source-recovery"],queryFn:async()=>{const {data,error}=await supabase.functions.invoke("restaurant-source-probe",{body:{action:"list"}});if(error)throw error;if(!Array.isArray(data?.candidates)||!Array.isArray(data?.unresolved)||!Array.isArray(data?.unmatched))throw Error("Invalid registry response");return data as Registry},staleTime:60000,retry:false});
 const [busy,setBusy]=useState<string|null>(null),[results,setResults]=useState<Record<string,Result>>({}),[error,setError]=useState("");
 async function check(key:string){
  if(busy)return;setBusy(key);setError("");
  try{const {data,error}=await supabase.functions.invoke("restaurant-source-probe",{body:{action:"probe",key}});if(error||data?.key!==key||!labels[data?.status])throw Error("Probe failed");setResults(old=>({...old,[key]:data as Result}))}
  catch{setError("Unable to complete the source check. Confirm the diagnostic function is deployed and you are signed in as an administrator.")}
  finally{setBusy(null)}
 }
 return <Card><CardHeader><CardTitle>Restaurant source recovery</CardTitle><p className="text-sm text-muted-foreground">Check candidate websites from the production worker. These checks do not change sources, publish offers or advance the last successful refresh date.</p></CardHeader><CardContent className="space-y-4">
 {registry.isPending?<p role="status" className="text-sm">Loading source registry…</p>:registry.isError?<p role="alert" className="text-sm">Diagnostic registry unavailable. <Button variant="outline" size="sm" onClick={()=>void registry.refetch()}>Retry</Button></p>:<>
 <p className="text-sm">{registry.data.candidates.length} candidate websites · {Object.keys(results).length} checked during this visit</p>
 <div className="divide-y">{registry.data.candidates.map(c=>{const result=results[c.key];return <div key={c.key} className="space-y-2 py-3"><div className="flex flex-wrap gap-2 items-center justify-between"><h3 className="font-medium">{c.name}</h3><Button size="sm" variant="outline" className="min-h-11" disabled={!!busy} onClick={()=>void check(c.key)}>{busy===c.key?"Checking…":"Check candidate"}</Button></div><RegistryRows rows={c.registered}/><a className="block break-all text-sm underline" href={c.url} target="_blank" rel="noreferrer">{c.url}</a>{c.registered.filter(r=>r.status==="active").length>1&&<p className="text-xs text-amber-700">Duplicate active sources — review before switching.</p>}{result&&<div role="status" className="rounded-md bg-muted p-2 text-xs"><p className="font-medium">{labels[result.status]}{result.httpStatus?" · HTTP "+result.httpStatus:""}</p><p>{new Date(result.checkedAt).toLocaleString()} · business hint {result.identityMatch?"found":"not found"} · location hint {result.locationMatch?"found":"not found"}{result.truncated?" · limited page sample":""}</p><p>Not a verification of current offers.</p></div>}</div>})}</div>
 <h3 className="font-medium">Needs identity review</h3>{registry.data.unresolved.map(r=><div key={r.name} className="space-y-1 border-b pb-2"><p className="text-sm font-medium">{r.name}</p><p className="text-xs text-muted-foreground">{r.reason}</p><RegistryRows rows={r.registered}/></div>)}
 {!!registry.data.unmatched.length&&<div><h3 className="font-medium">Other registered sources</h3><RegistryRows rows={registry.data.unmatched}/></div>}
 </>}{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
 </CardContent></Card>
}
