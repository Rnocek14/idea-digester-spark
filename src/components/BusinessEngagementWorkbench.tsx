import AgencyWebsiteStudio from "@/components/AgencyWebsiteStudio";
import {useState} from "react";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {supabase} from "@/integrations/supabase/client";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Textarea} from "@/components/ui/textarea";
import {Card} from "@/components/ui/card";
import {BUSINESS_SERVICE_LABELS,inquiryService} from "@/lib/businessServiceInterest";
import {ENGAGEMENT_SERVICES,STAGE_LABELS,nextStages,termsLocked,evidenceLocked,closed,moneyCents,dollars,stageProblem,proposalText,buildPrompt,editableFields,type Engagement,type EngagementService,type Stage} from "@/lib/businessEngagement";
type Lead={id:string;business_name:string;notes:string|null};
function ProjectEditor({record,lead,onSaved}:{record:Engagement;lead:Lead;onSaved:(row:Engagement)=>void}){
 const [draft,setDraft]=useState(record),[setup,setSetup]=useState(dollars(record.setup_fee_cents)),[monthly,setMonthly]=useState(dollars(record.monthly_fee_cents)),[busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState(""),[output,setOutput]=useState("");
 const locked=termsLocked(record.stage),proofLocked=evidenceLocked(record.stage),finished=closed(record.stage);
 function set<K extends keyof Engagement>(key:K,value:Engagement[K]){setDraft(old=>({...old,[key]:value}));setOutput("");setMessage("")}
 function normalized(){return {...draft,setup_fee_cents:moneyCents(setup),monthly_fee_cents:moneyCents(monthly)}}
 function exportText(kind:"proposal"|"build"){
  try{const current=normalized();if(kind==="proposal"){const problem=stageProblem(current,"proposal");if(problem)throw Error(problem)}
   setOutput(kind==="proposal"?proposalText(lead.business_name,current):buildPrompt(lead.business_name,current));setError("");setMessage("Draft prepared for your review. Nothing was sent.");
  }catch(e){setError(e instanceof Error?e.message:"Unable to prepare draft.")}
 }
 async function save(stage:Stage){
  if(busy)return;setError("");setMessage("");
  try{
   const current=normalized();const problem=stageProblem(current,stage);if(problem)throw Error(problem);
   if(stage!==record.stage&&!nextStages(record.stage).includes(stage))throw Error("Invalid stage change.");
   if(stage!==record.stage&&["agreed","delivered","cancelled"].includes(stage)&&!window.confirm(stage==="agreed"?"Confirm the client agreed to these exact terms. This locks the quote and scope.":stage==="delivered"?"Confirm actual client approval and completed delivery. This does not deploy anything.":"Cancel this project? The record will be retained."))return;
   setBusy(true);
   const result=await supabase.from("business_engagements").update({...editableFields(current),stage}).eq("lead_id",record.lead_id).eq("revision",record.revision).select("*").maybeSingle();
   if(result.error||!result.data)throw Error("Save not confirmed. Reload the current project before retrying; another editor may have changed it.");
   onSaved(result.data);
  }catch(e){setError(e instanceof Error?e.message:"Unable to save.")}
  finally{setBusy(false)}
 }
 const text=(key:"goal"|"scope"|"agreement_reference"|"build_brief"|"preview_reference"|"qa_summary"|"client_approval_reference"|"delivery_reference"|"next_action",label:string,max:number,disabled=false,rows=3)=><label className="block space-y-1 text-sm font-medium">{label}<Textarea value={draft[key]} maxLength={max} rows={rows} disabled={busy||disabled} onChange={e=>set(key,e.target.value)} className="font-normal"/></label>;
 return <div className="space-y-4">
  <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full border px-3 py-1 text-xs font-semibold">{STAGE_LABELS[record.stage as Stage]||record.stage}</span><span className="text-xs text-muted-foreground">Saved revision {record.revision}</span></div>
  <label className="block space-y-1 text-sm font-medium">Service<select value={draft.service} disabled={locked||busy} onChange={e=>set("service",e.target.value)} className="min-h-11 w-full rounded-md border px-2 font-normal">{ENGAGEMENT_SERVICES.map(s=><option key={s} value={s}>{BUSINESS_SERVICE_LABELS[s]}</option>)}</select></label>
  {text("goal","Business goal",1500,locked,2)}{text("scope","Defined deliverables, exclusions, ownership and support",4000,locked,4)}
  <div className="grid gap-2 sm:grid-cols-2"><label className="block space-y-1 text-sm font-medium">Setup fee (USD)<Input value={setup} inputMode="decimal" disabled={locked||busy} onChange={e=>{setSetup(e.target.value);setOutput("")}} placeholder="Explicit amount or 0"/></label><label className="block space-y-1 text-sm font-medium">Monthly fee (USD)<Input value={monthly} inputMode="decimal" disabled={locked||busy} onChange={e=>{setMonthly(e.target.value);setOutput("")}} placeholder="Explicit amount or 0"/></label></div>
  {locked&&<p className="text-xs text-muted-foreground">Agreed or closed terms are locked.</p>}
  {text("agreement_reference","Written agreement reference (no credentials or payment details)",1000,locked,2)}
  {["agreed","production","review","delivered"].includes(record.stage)&&<div className="space-y-3 border-t pt-3"><h3 className="font-semibold">Production & quality assurance</h3>{text("build_brief","Verified public business facts, authorized assets and private preview requirements",4000,proofLocked,5)}{text("preview_reference","Private preview/version reference",1000,proofLocked,2)}{text("qa_summary","QA evidence: mobile, accessibility, forms/links, facts, asset rights and scope",2000,proofLocked,4)}{record.stage==="review"&&<p className="text-xs text-muted-foreground">Return to production to revise the reviewed work. That clears prior QA and approval.</p>}</div>}
  {["review","delivered"].includes(record.stage)&&<div className="space-y-3 border-t pt-3"><h3 className="font-semibold">Approval & actual delivery</h3>{text("client_approval_reference","Client approval reference for the exact reviewed version",1000,finished,2)}{text("delivery_reference","Completed delivery / verification reference",1000,finished,2)}</div>}
  {["agreed","production"].includes(record.stage)&&["website","both"].includes(record.service)&&<AgencyWebsiteStudio businessName={lead.business_name} onBrief={brief=>{const next=[draft.build_brief.trim(),brief].filter(Boolean).join("\n\n");if(next.length>4000){setError("The combined project brief exceeds 4,000 characters.");return false;}set("build_brief",next);return true}}/>}
  {text("next_action","Next action",1000,false,2)}
  <label className="block space-y-1 text-sm font-medium">Next due date<Input type="date" value={draft.next_due_date||""} disabled={busy} onChange={e=>set("next_due_date",e.target.value||null)}/></label>
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}{message&&<p role="status" className="text-sm">{message}</p>}
  <div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={()=>void save(record.stage as Stage)}>Save current stage</Button>{nextStages(record.stage).map(stage=><Button key={stage} disabled={busy} variant="outline" onClick={()=>void save(stage)}>{stage==="production"&&record.stage==="review"?"Return for revisions":stage==="agreed"?"Record agreement":stage==="delivered"?"Record completed delivery":stage==="cancelled"?"Cancel project":"Move to "+STAGE_LABELS[stage]}</Button>)}</div>
  <div className="space-y-2 border-t pt-3"><h3 className="text-sm font-semibold">Prepare work</h3><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy} onClick={()=>exportText("proposal")}>Prepare proposal draft</Button>{["agreed","production","review"].includes(record.stage)&&<Button variant="outline" disabled={busy} onClick={()=>exportText("build")}>Prepare private build brief</Button>}</div>{output&&<><Textarea readOnly value={output} rows={8} onFocus={e=>e.target.select()}/><Button variant="outline" onClick={async()=>{try{await navigator.clipboard.writeText(output);setMessage("Copied. Nothing was sent.")}catch{setMessage("Select the draft text to copy it.")}}}>Copy draft</Button></>}<p className="text-xs text-muted-foreground">Drafts for a separate private build workspace, not a contract, invoice, automated builder or deployment.</p></div>
 </div>
}
export default function BusinessEngagementWorkbench({lead}:{lead:Lead}){
 const qc=useQueryClient(),key=["business-engagement",lead.id],requested=inquiryService(lead.notes),[service,setService]=useState<EngagementService>(requested==="marketing"||requested==="both"?requested:"website"),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const query=useQuery({queryKey:key,queryFn:async()=>{const r=await supabase.from("business_engagements").select("*").eq("lead_id",lead.id).maybeSingle();if(r.error)throw r.error;return r.data},retry:false});
 async function start(){if(busy)return;setBusy(true);setError("");try{const r=await supabase.from("business_engagements").insert({lead_id:lead.id,service}).select("*").single();if(r.error||!r.data)throw Error("Project creation not confirmed. Refresh before retrying.");qc.setQueryData(key,r.data);void qc.invalidateQueries({queryKey:["engagement-overview"]})}catch(e){setError(e instanceof Error?e.message:"Unable to create project.")}finally{setBusy(false)}}
 return <Card className="space-y-3 p-3 sm:p-4"><h2 className="text-lg font-semibold">Website & marketing workbench</h2><p className="text-xs text-muted-foreground">Private operator workflow. Independent of editorial coverage and advertising contracts. No messages, charges or deployments are triggered here.</p>
 {query.isPending?<p className="text-sm">Loading project…</p>:query.isError?<p role="alert" className="text-sm">Project unavailable. <button type="button" className="underline" onClick={()=>void query.refetch()}>Reload</button></p>:query.data?<><ProjectEditor key={query.data.lead_id+":"+query.data.revision} record={query.data} lead={lead} onSaved={row=>{qc.setQueryData(key,row);void qc.invalidateQueries({queryKey:["engagement-overview"]})}}/><button type="button" className="text-xs underline" onClick={()=>void query.refetch()}>Reload saved project (discard unsaved edits)</button></>:<><p className="text-sm">Start a separate agency project only after reviewing this inquiry. One project per lead in the pilot.</p><label className="block text-sm">Proposed service<select className="mt-1 min-h-11 w-full rounded border px-2" value={service} onChange={e=>setService(e.target.value as EngagementService)}>{ENGAGEMENT_SERVICES.map(s=><option key={s} value={s}>{BUSINESS_SERVICE_LABELS[s]}</option>)}</select></label><Button disabled={busy} onClick={()=>void start()}>Start private project</Button>{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}</>}
 </Card>
}
