import {useState} from "react";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {supabase} from "@/integrations/supabase/client";
import {NOTICE_PREFIX,noticeSlug,parseNoticeRequest,noticeType} from "@/lib/neighborhoodNotices";
import {Button} from "@/components/ui/button";

export default function NoticeModeration(){
 const client=useQueryClient(),[selected,setSelected]=useState<string|null>(null),[title,setTitle]=useState(""),[body,setBody]=useState(""),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const queue=useQuery({queryKey:["notice-review"],queryFn:async()=>{
  const {data,error}=await supabase.from("community_submissions").select("id,body,created_at").eq("city_id","default").eq("kind","tip").eq("status","pending").like("body",NOTICE_PREFIX+"%").order("created_at",{ascending:false}).limit(100);
  if(error)throw error;return (data||[]).filter(r=>parseNoticeRequest(r.body));
 },retry:1});
 const current=useQuery({queryKey:["notice-published"],queryFn:async()=>{
  const {data,error}=await supabase.from("community_posts").select("id,title,published_at").eq("city_id","default").eq("category","neighbor_notes").eq("status","published").like("slug","notice-%").order("published_at",{ascending:false}).limit(40);
  if(error)throw error;return data||[];
 },retry:1});
 const row=queue.data?.find(x=>x.id===selected),request=row?parseNoticeRequest(row.body):null;
 const eligible=!!row&&!!request&&confirmed&&title.trim().length>=4&&body.trim().length>=50;
 function refresh(){void client.invalidateQueries({queryKey:["notice-review"]});void client.invalidateQueries({queryKey:["notice-published"]});void client.invalidateQueries({queryKey:["neighborhood-board"]})}
 function open(id:string){setSelected(id);setTitle("");setBody("");setConfirmed(false);setMessage("")}
 async function publish(){
  if(!eligible||!row||!request||busy)return;
  setBusy(true);setMessage("");
  try{
   const slug=noticeSlug(request.kind,row.id),now=new Date().toISOString();
   const {data:auth,error:authError}=await supabase.auth.getUser();
   if(authError||!auth.user)throw Error("Sign in again.");
   const pending=await supabase.from("community_submissions").select("id").eq("city_id","default").eq("kind","tip").eq("status","pending").eq("id",row.id).maybeSingle();
   if(pending.error||!pending.data)throw Error("This request is no longer pending.");
   const existing=await supabase.from("community_posts").select("id,status").eq("city_id","default").eq("slug",slug).maybeSingle();
   if(existing.error)throw existing.error;
   if(existing.data&&existing.data.status!=="published")throw Error("An existing notice is withdrawn. Review it separately.");
   if(!existing.data){
    const {data,error}=await supabase.from("community_posts").insert({city_id:"default",slug,title:title.trim(),body_md:body.trim(),excerpt:body.trim().slice(0,240),category:"neighbor_notes",status:"published",published_at:now,reviewed_at:now,reviewed_by:auth.user.id}).select("id").single();
    if(error||!data)throw error||Error("Publication not confirmed.");
   }
   const result=await supabase.from("community_submissions").update({status:"published"}).eq("id",row.id).eq("city_id","default").eq("kind","tip").eq("status","pending").select("id").maybeSingle();
   if(result.error||!result.data){setMessage("Notice is public, but the inbox update failed. Refresh and review before retrying.");refresh();return}
   setMessage("Notice published.");setSelected(null);refresh();
  }catch(err){setMessage(err instanceof Error?err.message:"Publication not confirmed. Refresh and check the record.");refresh()}finally{setBusy(false)}
 }
 async function reject(){
  if(!row||busy)return;setBusy(true);
  try{const {data,error}=await supabase.from("community_submissions").update({status:"rejected"}).eq("id",row.id).eq("city_id","default").eq("kind","tip").eq("status","pending").select("id").maybeSingle();if(error||!data)throw Error("Request no longer pending.");setSelected(null);setMessage("Request declined.");refresh()}catch{setMessage("Could not decline the request.")}finally{setBusy(false)}
 }
 async function withdraw(id:string){
  if(busy||!window.confirm("Withdraw this notice from the public board?"))return;setBusy(true);
  try{const {data,error}=await supabase.from("community_posts").update({status:"draft"}).eq("city_id","default").eq("id",id).eq("category","neighbor_notes").eq("status","published").like("slug","notice-%").select("id").maybeSingle();if(error||!data)throw Error("No published notice found.");setMessage("Notice withdrawn.");refresh()}catch{setMessage("Could not withdraw the notice.")}finally{setBusy(false)}
 }
 return <section className="space-y-4 rounded-lg border bg-white p-4">
  <h2 className="text-xl font-semibold">Neighborhood notice review</h2><p className="text-sm text-slate-600">Lake Geneva pilot. Verify facts, relevance, dates and permission. Write a separate public notice; never copy private contact details, private addresses, accusations or emergency reports.</p>
  {queue.isPending?<p>Loading requests…</p>:queue.isError?<p role="alert">Unable to load the private review queue.</p>:!queue.data?.length?<p className="text-sm text-slate-600">No pending notice requests.</p>:<ul className="space-y-2">{queue.data.map(x=><li key={x.id}><button type="button" disabled={busy} onClick={()=>open(x.id)} className="min-h-11 w-full rounded border p-3 text-left text-sm hover:bg-slate-50">{noticeType(parseNoticeRequest(x.body)?.kind)?.label} · {new Date(x.created_at).toLocaleDateString()}</button></li>)}</ul>}
  {row&&request&&<div className="space-y-3 border-t pt-4">
   <h3 className="font-semibold">Private request — {noticeType(request.kind)?.label}</h3><p className="whitespace-pre-wrap break-words rounded bg-slate-100 p-3 text-sm">{request.body}</p>
   <label className="block text-sm font-medium">Public title<input maxLength={200} value={title} disabled={busy} onChange={e=>{setTitle(e.target.value);setConfirmed(false)}} className="mt-1 min-h-11 w-full rounded border px-3"/></label>
   <label className="block text-sm font-medium">Public details (50–2000 characters)<textarea rows={5} maxLength={2000} value={body} disabled={busy} onChange={e=>{setBody(e.target.value);setConfirmed(false)}} className="mt-1 w-full rounded border p-3"/></label>
   <label className="flex items-start gap-2 text-sm"><input type="checkbox" disabled={busy} checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>I have verified the facts, dates, permission and privacy of this public text.</label>
   <div className="flex flex-wrap gap-2"><Button disabled={busy||!eligible} onClick={()=>void publish()}>Publish reviewed notice</Button><Button variant="outline" disabled={busy} onClick={()=>void reject()}>Decline request</Button></div>
  </div>}
  {message&&<p role="status" className="text-sm">{message}</p>}
  <div className="border-t pt-3"><h3 className="font-semibold">Published notices</h3>{current.isError?<p>Unable to load notices.</p>:current.isPending?<p>Loading…</p>:!current.data?.length?<p className="text-sm">No published notices.</p>:<ul className="divide-y">{current.data.map(p=><li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"><span>{p.title}</span><Button variant="outline" size="sm" disabled={busy} onClick={()=>void withdraw(p.id)}>Withdraw</Button></li>)}</ul>}</div>
 </section>
}
