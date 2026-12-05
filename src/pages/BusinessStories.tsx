import {useCallback,useEffect,useState} from "react";
import BusinessStoryImpact from "@/components/BusinessStoryImpact";
import {supabase} from "@/integrations/supabase/client";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Textarea} from "@/components/ui/textarea";
import {Card} from "@/components/ui/card";
import {Label} from "@/components/ui/label";
import {Badge} from "@/components/ui/badge";
import {Link} from "@/lib/router-compat";
import {businessTip,isBusinessTip,businessStoryInvite,storyEditorCanPublish,storyDraftId,BUSINESS_TIP_PREFIX} from "@/lib/businessParticipation";
import {businessStoryPath,BUSINESS_STORY_LABELS} from "@/lib/publicBusinessStories";
import type {Database} from "@/integrations/supabase/types";
type Story=Database["public"]["Tables"]["business_stories"]["Row"];
type Tip=Pick<Database["public"]["Tables"]["community_submissions"]["Row"],"id"|"body"|"created_at"|"submitter_name"|"submitter_email">;
type Place={id:string;name:string};
const CITY="default";
const ORIGIN="https://lakegenevabrief.com";
const TYPES=Object.entries(BUSINESS_STORY_LABELS);
function StoryReview({story,busy,onGenerate,onPublish,onStatus}:{story:Story;busy:boolean;onGenerate:()=>void;onPublish:(body:string,citation:string)=>void;onStatus:(status:"rejected"|"archived")=>void}){
 const [body,setBody]=useState(story.final_body||story.ai_draft||""),[citation,setCitation]=useState(story.source_citation||""),[confirmed,setConfirmed]=useState(false);
 useEffect(()=>{setBody(story.final_body||story.ai_draft||"");setCitation(story.source_citation||"");setConfirmed(false)},[story.final_body,story.ai_draft,story.source_citation,story.status]);
 const draft=["pending","ai_drafted","approved"].includes(story.status);
 return <Card className="space-y-3 p-4 sm:p-5"><div className="flex flex-wrap items-center gap-2"><Badge variant="outline">{story.status}</Badge><span className="font-medium">{story.business_name}</span><span className="text-xs text-muted-foreground">{BUSINESS_STORY_LABELS[story.story_type]||story.story_type}</span></div><h3 className="font-semibold">{story.headline}</h3><details><summary className="min-h-11 cursor-pointer text-sm font-medium">Private source facts</summary><p className="whitespace-pre-wrap break-words text-sm">{story.raw_input}</p>{story.owner_quote&&<p className="mt-2 text-sm">Original quote: {story.owner_quote}</p>}</details>
 {draft?<><div className="space-y-1"><Label htmlFor={"body-"+story.id}>Final public story</Label><Textarea id={"body-"+story.id} value={body} onChange={e=>{setBody(e.target.value);setConfirmed(false)}} rows={6} maxLength={6000} disabled={busy}/></div><div className="space-y-1"><Label htmlFor={"citation-"+story.id}>Public source attribution (no private contact details)</Label><Input id={"citation-"+story.id} value={citation} maxLength={300} disabled={busy} onChange={e=>{setCitation(e.target.value);setConfirmed(false)}}/></div>{story.photo_url&&<p className="break-all text-xs text-muted-foreground">Photo to verify: {story.photo_url}</p>}<label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)}/>I verified the exact final text, quotes, business identity, dates, public attribution, and any photo rights. No private information is included.</label><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy||story.status==="approved"} onClick={onGenerate}>Generate AI draft</Button><Button disabled={busy||!storyEditorCanPublish(body,citation,confirmed)} onClick={()=>onPublish(body.trim(),citation.trim())}>Publish reviewed story</Button><Button variant="ghost" disabled={busy} onClick={()=>onStatus("rejected")}>Reject</Button></div><p className="text-xs text-muted-foreground">AI is optional. Your final edit is saved when you publish; regenerating replaces the unsaved draft.</p></>:story.status==="published"?<><p className="whitespace-pre-wrap break-words text-sm">{story.final_body}</p><div className="flex flex-wrap gap-2"><Link to={businessStoryPath(story.id)} className="inline-flex min-h-11 items-center text-sm font-semibold underline">Open public story & sharing kit</Link><Button variant="outline" disabled={busy} onClick={()=>onStatus("archived")}>Withdraw story</Button></div></>:null}
 </Card>
}
export default function BusinessStories(){
 const [stories,setStories]=useState<Story[]>([]),[tips,setTips]=useState<Tip[]>([]),[businesses,setBusinesses]=useState<Place[]>([]);
 const [loading,setLoading]=useState(true),[error,setError]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const [tipId,setTipId]=useState<string|null>(null),[businessId,setBusinessId]=useState(""),[name,setName]=useState(""),[kind,setKind]=useState("owner_spotlight"),[headline,setHeadline]=useState(""),[facts,setFacts]=useState(""),[quote,setQuote]=useState(""),[photo,setPhoto]=useState(""),[citation,setCitation]=useState(""),[invite,setInvite]=useState("");
 const load=useCallback(async()=>{
  setLoading(true);setError("");
  try{
   const [a,b,c]=await Promise.all([
    supabase.from("business_stories").select("*").eq("city_id",CITY).order("created_at",{ascending:false}).limit(100),
    supabase.from("community_submissions").select("id,body,created_at,submitter_name,submitter_email").eq("city_id",CITY).eq("kind","tip").eq("status","pending").like("body",BUSINESS_TIP_PREFIX+"%").order("created_at",{ascending:false}).limit(100),
    supabase.from("business_profiles").select("id,name").eq("city_id",CITY).eq("status","active").or("is_hidden.is.null,is_hidden.eq.false").is("merged_into_id",null).order("name").limit(500)
   ]);
   if(a.error||b.error||c.error)throw Error("Unable to load the private editorial queue. Verify administrator access.");
   setStories(a.data||[]);setTips((b.data||[]).filter(t=>isBusinessTip(t.body)));setBusinesses(c.data||[]);
  }catch(e){setError(e instanceof Error?e.message:"Unable to load the queue.")}
  finally{setLoading(false)}
 },[]);
 useEffect(()=>{void load()},[load]);
 const selected=tips.find(t=>t.id===tipId);
 const unprocessed=tips.filter(t=>!stories.some(s=>s.id===t.id));
 const reset=()=>{setTipId(null);setBusinessId("");setName("");setHeadline("");setFacts("");setQuote("");setPhoto("");setCitation("");setKind("owner_spotlight")};
 async function run(action:()=>Promise<void>){
  if(busy)return;setBusy(true);setMessage("");setError("");
  try{await action();await load()}catch(e){setError(e instanceof Error?e.message:"Operation failed. Refresh and review before retrying.")}
  finally{setBusy(false)}
 }
 async function create(){
  await run(async()=>{
   if(name.trim().length<2||headline.trim().length<4||facts.trim().length<10)throw Error("Enter the business, a headline and verified facts.");
   const {data:auth,error}=await supabase.auth.getUser();if(error||!auth.user)throw Error("Sign in again.");
   if(businessId&&!businesses.some(b=>b.id===businessId&&b.name===name))throw Error("Select the matching local business or leave the directory link empty.");
   if(tipId){
    const check=await supabase.from("community_submissions").select("id").eq("id",tipId).eq("city_id",CITY).eq("kind","tip").eq("status","pending").like("body",BUSINESS_TIP_PREFIX+"%").maybeSingle();
    if(check.error||!check.data)throw Error("This source request is no longer pending.");
   }
   if(photo.trim()){try{const u=new URL(photo.trim());if(u.protocol!=="https:"||u.username||u.password)throw Error()}catch{throw Error("Use a valid HTTPS photo URL, or leave it blank.")}}
   const id=storyDraftId(tipId);
   const result=await supabase.from("business_stories").insert({...(id?{id}:{}),city_id:CITY,business_id:businessId||null,business_name:name.trim(),story_type:kind,headline:headline.trim(),raw_input:facts.trim(),owner_quote:quote.trim()||null,photo_url:photo.trim()||null,source_citation:citation.trim()||null,submitted_by:auth.user.id,submitter_role:"editor",status:"pending",metadata:id?{source_tip_id:id}:{} }).select("id").single();
   if(result.error||!result.data)throw Error("Draft not created. Refresh before retrying; the same request cannot create a second draft.");
   reset();setMessage("Draft created. The original request remains private.");
  })
 }
 async function generate(story:Story){
  await run(async()=>{const {data,error}=await supabase.functions.invoke("generate-business-story",{body:{story_id:story.id}});if(error||data?.ok!==true)throw Error("AI draft was not generated.");setMessage("AI draft ready for review.")})
 }
 async function publish(story:Story,body:string,source:string){
  await run(async()=>{
   if(!storyEditorCanPublish(body,source,true))throw Error("Final text and attribution are required.");
   const {data:auth,error}=await supabase.auth.getUser();if(error||!auth.user)throw Error("Sign in again.");
   const now=new Date().toISOString();
   const result=await supabase.from("business_stories").update({status:"published",final_body:body,source_citation:source,approved_by:auth.user.id,approved_at:now,published_at:now}).eq("id",story.id).eq("city_id",CITY).eq("status",story.status).eq("updated_at",story.updated_at).select("id").maybeSingle();
   if(result.error||!result.data)throw Error("Publication not confirmed; refresh and review the current draft.");
   setMessage("Story published. Open the public link to verify and share.");
  })
 }
 async function changeStatus(story:Story,status:"rejected"|"archived"){
  if(!window.confirm(status==="archived"?"Withdraw this public story?":"Reject this private draft?"))return;
  await run(async()=>{const r=await supabase.from("business_stories").update({status}).eq("id",story.id).eq("city_id",CITY).eq("status",story.status).select("id").maybeSingle();if(r.error||!r.data)throw Error("Status change not confirmed.");setMessage(status==="archived"?"Story withdrawn.":"Draft rejected.")})
 }
 return <div className="mx-auto max-w-5xl space-y-5 p-3 sm:p-6"><header><h1 className="text-2xl font-bold">From Main Street · Editorial desk</h1><p className="mt-1 text-sm text-muted-foreground">Lake Geneva pilot. Free owner submissions, verified facts, optional AI drafting, human approval, then a public story and sharing kit.</p></header>
 {error&&<p role="alert" className="rounded border p-3 text-sm text-destructive">{error}</p>}{message&&<p role="status" className="rounded border p-3 text-sm">{message}</p>}
 <div className="grid grid-cols-3 gap-2">{[["New requests",unprocessed.length],["Drafts",stories.filter(s=>["pending","ai_drafted","approved"].includes(s.status)).length],["Published",stories.filter(s=>s.status==="published").length]].map(([label,count])=><Card key={label} className="p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-bold">{loading||error?"—":count}</p></Card>)}</div>
 <Button variant="outline" disabled={busy||loading} onClick={()=>void load()}>Refresh editorial desk</Button>
 <Card className="space-y-3 p-4"><h2 className="text-lg font-semibold">Owner update inbox</h2><p className="text-sm text-muted-foreground">Private requests. Verify identity and facts before writing anything public. Request text and contact details are never copied into a draft automatically.</p>{loading?<p className="text-sm">Loading…</p>:error?<p className="text-sm">Review queue unavailable.</p>:unprocessed.length===0?<p className="text-sm">No unstaged business requests.</p>:unprocessed.map(t=><div key={t.id} className="space-y-2 border-t pt-3"><p className="text-xs text-muted-foreground">{new Date(t.created_at).toLocaleDateString()} · {t.submitter_name||"Name not supplied"}</p><p className="whitespace-pre-wrap break-words text-sm">{t.body.slice(BUSINESS_TIP_PREFIX.length)}</p>{t.submitter_email&&<p className="break-all text-xs">Private reply address: {t.submitter_email}</p>}<Button variant="outline" disabled={busy} onClick={()=>{reset();setTipId(t.id);document.getElementById("new-business-draft")?.scrollIntoView({block:"start"})}}>Start reviewed draft</Button></div>)}</Card>
 <Card id="new-business-draft" className="scroll-mt-20 space-y-3 p-4"><h2 className="text-lg font-semibold">Create a story draft</h2>{selected&&<p className="text-sm">Linked to a private owner request. <button type="button" className="underline" onClick={reset}>Clear selection</button></p>}
 <label className="block text-sm font-medium">Link to a local directory listing<select className="mt-1 min-h-11 w-full rounded border px-2" value={businessId} onChange={e=>{setBusinessId(e.target.value);setName(businesses.find(b=>b.id===e.target.value)?.name||"")}}><option value="">Unlinked / not in directory yet</option>{businesses.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
 <label className="block text-sm font-medium">Business name<Input value={name} readOnly={!!businessId} onChange={e=>setName(e.target.value)} maxLength={200}/></label>
 <label className="block text-sm font-medium">Story type<select className="mt-1 min-h-11 w-full rounded border px-2" value={kind} onChange={e=>setKind(e.target.value)}>{TYPES.map(([k,label])=><option key={k} value={k}>{label}</option>)}</select></label>
 <label className="block text-sm font-medium">Headline<Input value={headline} onChange={e=>setHeadline(e.target.value)} maxLength={200}/></label>
 <label className="block text-sm font-medium">Verified facts suitable for an AI draft (no private contacts or private details)<Textarea value={facts} onChange={e=>setFacts(e.target.value)} rows={4} maxLength={2000}/></label>
 <label className="block text-sm font-medium">Approved verbatim quote (optional)<Textarea value={quote} onChange={e=>setQuote(e.target.value)} maxLength={600}/></label>
 <label className="block text-sm font-medium">Photo URL with publication permission (optional)<Input value={photo} onChange={e=>setPhoto(e.target.value)} maxLength={500}/></label>
 <label className="block text-sm font-medium">Public source attribution<Input value={citation} onChange={e=>setCitation(e.target.value)} maxLength={300}/></label>
 <Button disabled={busy||loading} onClick={()=>void create()}>Create private draft</Button></Card>
 <Card className="space-y-3 p-4"><h2 className="text-lg font-semibold">Invite a business</h2><p className="text-sm text-muted-foreground">Prepare an invitation for a business you know. Nothing is sent automatically. Free editorial consideration, not guaranteed publication.</p><Button variant="outline" onClick={()=>setInvite(businessStoryInvite(name,"Lake Geneva Brief",ORIGIN))}>Prepare invitation{ name?" for "+name:""}</Button>{invite&&<><Textarea readOnly value={invite} rows={5} onFocus={e=>e.target.select()}/><Button variant="outline" onClick={async()=>{try{await navigator.clipboard.writeText(invite);setMessage("Invitation copied. Nothing was sent.")}catch{setMessage("Select the invitation text to copy it.")}}}>Copy invitation</Button></>}</Card>
 {!loading&&!error&&<BusinessStoryImpact stories={stories.filter(s=>s.status==="published").map(s=>({id:s.id,business_name:s.business_name,headline:s.headline}))}/>}
 <section className="space-y-3"><h2 className="text-lg font-semibold">Story queue</h2>{!loading&&!error&&!stories.length&&<p className="text-sm text-muted-foreground">No drafts yet.</p>}{stories.map(s=><StoryReview key={s.id} story={s} busy={busy||loading} onGenerate={()=>void generate(s)} onPublish={(body,source)=>void publish(s,body,source)} onStatus={status=>void changeStatus(s,status)}/>)}</section></div>
}
