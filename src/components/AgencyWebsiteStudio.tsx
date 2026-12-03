import {useRef,useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Textarea} from "@/components/ui/textarea";
import {CONCEPT_STYLES,MAX_IMAGE_BYTES,MAX_CONCEPT_FILE,emptyConcept,normalizeConcept,conceptProblems,conceptFilename,conceptHandoff,renderWebsiteConcept,validConceptPhoto,type WebsiteConcept,type ConceptStyle} from "@/lib/agencyWebsiteConcept";

const REVIEW_AREAS=["Mobile layout and navigation","Clarity of services and location","Visible public contact path","Accessibility and keyboard use","Accuracy of business facts and asset rights","Performance and broken links"] as const;
function saveFile(data:string,name:string,type:string){
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export default function AgencyWebsiteStudio({businessName,onBrief}:{businessName:string;onBrief:(brief:string)=>boolean}){
 const [open,setOpen]=useState(false),[draft,setDraft]=useState(()=>emptyConcept(businessName)),[reviewed,setReviewed]=useState(false),[html,setHtml]=useState(""),[device,setDevice]=useState<"desktop"|"mobile">("desktop"),[error,setError]=useState(""),[status,setStatus]=useState(""),[audit,setAudit]=useState<Record<string,{status:string;evidence:string}>>({}),[auditUrl,setAuditUrl]=useState("");
 const generation=useRef(0);
 const clear=()=>{setReviewed(false);setHtml("");setStatus("");setError("")};
 function set<K extends keyof WebsiteConcept>(key:K,value:WebsiteConcept[K]){generation.current++;setDraft(old=>({...old,[key]:value}));clear()}
 function service(index:number,key:"title"|"description",value:string){set("services",draft.services.map((s,i)=>i===index?{...s,[key]:value}:s))}
 async function photo(file:File|undefined){
  if(!file)return;
  const token=++generation.current;
  clear();
  try{
   if(file.size>MAX_IMAGE_BYTES||!["image/jpeg","image/png","image/webp"].includes(file.type))throw Error("Choose a JPEG, PNG or WebP image under 2 MB.");
   const data=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(Error("Could not read image"));r.readAsDataURL(file)});
   if(!validConceptPhoto(data))throw Error("Invalid image encoding.");
   await new Promise<void>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve();img.onerror=()=>reject(Error("Image cannot be decoded."));img.src=data});
   if(generation.current===token)setDraft(old=>({...old,photo:data}));
  }catch(e){if(generation.current===token)setError(e instanceof Error?e.message:"Could not open photo.")}
 }
 async function loadFile(file:File|undefined){
  if(!file)return;const token=++generation.current;
  try{
   if(file.size>MAX_CONCEPT_FILE)throw Error("Concept file is too large.");
   const next=normalizeConcept(JSON.parse(await file.text()));
   if(generation.current!==token)return;
   if(next.name.toLowerCase()!==businessName.trim().toLowerCase()&&!window.confirm("This file names a different business. Confirm that this is the intended project before importing."))return;
   setDraft(next);clear();setStatus("Local draft loaded. Review the facts and assets again.");
  }catch(e){if(generation.current===token)setError(e instanceof Error?e.message:"Could not read draft.")}
 }
 function create(){
  try{if(!reviewed)throw Error("Confirm the public facts and photo permission first.");setHtml(renderWebsiteConcept(draft));setError("");setStatus("Private concept generated. Nothing has been published.")}
  catch(e){setError(e instanceof Error?e.message:"Could not generate concept.")}
 }
 function handoff(){
  const assessed=REVIEW_AREAS.flatMap(a=>{const row=audit[a];return row?.status&&row.status!=="unknown"&&row.evidence.trim()?[a+": "+row.status+" — "+row.evidence.trim()]:[]});
  const report=assessed.length?["Operator website review (not an automated audit)",...(auditUrl.trim()?["Reviewed URL: "+auditUrl.trim()]:[]),...assessed,...REVIEW_AREAS.filter(a=>!assessed.some(s=>s.startsWith(a+":"))).map(a=>a+": Not verified")].join("\n"):"";
  if(onBrief([conceptHandoff(draft),report].filter(Boolean).join("\n\n")))setStatus("Concept handoff prepared in the project brief. Save the project to retain that text.");else setError("The project brief could not accept the concept. Shorten the existing brief first.")
 }
 const field=(key:"name"|"area"|"headline"|"email"|"phone"|"photoAlt",label:string,maxLength:number)=><label className="block space-y-1 text-sm font-medium">{label}<Input value={draft[key]} onChange={e=>set(key,e.target.value)} maxLength={maxLength}/></label>;
 return <section className="space-y-3 rounded-xl border bg-muted/20 p-3" aria-label="Private website concept studio">
  <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">Private website concept studio</h3><p className="text-xs text-muted-foreground">A real responsive one-page starter for local service businesses.</p></div><Button type="button" variant="outline" onClick={()=>setOpen(!open)}>{open?"Close studio":"Open studio"}</Button></div>
  {open&&<div className="space-y-4">
   <p className="text-xs text-muted-foreground">Local-only draft. Nothing is sent to an AI, uploaded, or published. Use reviewed public business information and assets permitted for this purpose. Save the concept file before leaving or saving the project.</p>
   <details className="rounded-md border bg-background p-3"><summary className="cursor-pointer text-sm font-semibold min-h-10">Existing website review (optional)</summary><p className="mb-2 text-xs text-muted-foreground">Inspect the real website yourself. Unknown checks stay unknown; this does not fetch, score or certify the website.</p><label className="block space-y-1 text-sm">Reviewed public URL<Input value={auditUrl} maxLength={250} onChange={e=>setAuditUrl(e.target.value)}/></label><div className="mt-3 space-y-3">{REVIEW_AREAS.map(a=><div key={a} className="space-y-1"><label className="block text-sm font-medium">{a}<select className="mt-1 min-h-11 w-full rounded border bg-background px-2" value={audit[a]?.status||"unknown"} onChange={e=>setAudit(old=>({...old,[a]:{status:e.target.value,evidence:old[a]?.evidence||""}}))}><option value="unknown">Not verified</option><option value="meets">Observed satisfactory</option><option value="improve">Observed opportunity</option></select></label>{audit[a]?.status&&audit[a]?.status!=="unknown"&&<Textarea value={audit[a]?.evidence||""} rows={2} maxLength={250} placeholder="Specific observation, not a guess" onChange={e=>setAudit(old=>({...old,[a]:{status:old[a]?.status||"unknown",evidence:e.target.value}}))}/>}</div>)}</div></details>
   <div className="grid gap-3 sm:grid-cols-2">{field("name","Verified business name",120)}{field("area","Verified service area",120)}</div>
   {field("headline","Homepage headline",140)}
   <label className="block space-y-1 text-sm font-medium">Factual introduction<Textarea rows={3} maxLength={500} value={draft.intro} onChange={e=>set("intro",e.target.value)}/></label>
   <div className="space-y-2"><h4 className="text-sm font-semibold">Services</h4>{draft.services.map((s,i)=><div key={i} className="space-y-2 rounded border bg-background p-2"><label className="block text-sm">Service {i+1}<Input maxLength={100} value={s.title} onChange={e=>service(i,"title",e.target.value)}/></label><label className="block text-sm">Description<Textarea rows={2} maxLength={400} value={s.description} onChange={e=>service(i,"description",e.target.value)}/></label></div>)}{draft.services.length<6&&<Button type="button" size="sm" variant="outline" onClick={()=>set("services",[...draft.services,{title:"",description:""}])}>Add another service</Button>}</div>
   <label className="block space-y-1 text-sm font-medium">About the business (optional)<Textarea rows={4} maxLength={1000} value={draft.about} onChange={e=>set("about",e.target.value)}/></label>
   <div className="grid gap-3 sm:grid-cols-2">{field("email","Public business email",254)}{field("phone","Public business telephone",40)}</div>
   <p className="text-xs text-muted-foreground">At least one public contact method. No private lead contact details are imported automatically.</p>
   <div className="space-y-2"><h4 className="text-sm font-semibold">Design direction</h4><div className="grid grid-cols-3 gap-2">{Object.entries(CONCEPT_STYLES).map(([key,c])=><button type="button" key={key} aria-pressed={draft.style===key} onClick={()=>set("style",key as ConceptStyle)} className={"min-h-16 rounded border p-2 text-xs font-medium "+(draft.style===key?"ring-2 ring-primary":"")} style={{backgroundColor:c.paper,color:c.ink}}><span className="mx-auto mb-2 block h-3 w-10 rounded" style={{background:c.accent}}/>{c.label}</button>)}</div></div>
   <label className="block space-y-1 text-sm font-medium">Authorized hero photo (optional)<Input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{void photo(e.target.files?.[0]);e.target.value=""}}/></label>
   {draft.photo&&<><img src={draft.photo} alt="Selected concept photo" className="max-h-40 w-full rounded object-contain"/>{field("photoAlt","Photo description for accessibility",180)}<Button type="button" size="sm" variant="outline" onClick={()=>{set("photo","");set("photoAlt","")}}>Remove photo</Button></>}
   <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={reviewed} onChange={e=>{setReviewed(e.target.checked);if(!e.target.checked)setHtml("")}}/>I checked the business facts, public contact details and permission to use any photo in this private concept.</label>
   <Button type="button" disabled={!reviewed} onClick={create}>Generate private website preview</Button>
   {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}{status&&<p role="status" className="text-sm">{status}</p>}
   {html&&<div className="space-y-3 rounded-lg border bg-background p-2"><div className="flex flex-wrap gap-2"><Button type="button" variant={device==="desktop"?"default":"outline"} size="sm" onClick={()=>setDevice("desktop")}>Available width</Button><Button type="button" variant={device==="mobile"?"default":"outline"} size="sm" onClick={()=>setDevice("mobile")}>Phone width</Button></div><iframe title="Private business website preview" sandbox="" srcDoc={html} className="mx-auto block h-[560px] max-w-full rounded border bg-white" style={{width:device==="mobile"?"390px":"100%"}}/><p className="text-xs text-muted-foreground">The desktop view uses available dashboard width. Open the saved HTML locally for a full-size desktop review. No live forms or integrations.</p><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={()=>saveFile(html,conceptFilename(draft.name),"text/html")}>Save HTML concept</Button><Button type="button" variant="outline" onClick={()=>saveFile(JSON.stringify(normalizeConcept(draft)),conceptFilename(draft.name,"json"),"application/json")}>Save editable concept</Button><Button type="button" variant="outline" onClick={handoff}>Add to project brief</Button></div></div>}
   <label className="block space-y-1 text-xs font-medium">Reopen a saved editable concept<Input type="file" accept=".json,application/json" onChange={e=>{void loadFile(e.target.files?.[0]);e.target.value=""}}/></label>
  </div>}
 </section>
}
