import { useState } from "react";
import { Share2 } from "lucide-react";
import { localRecordPath,publicRecordId,type LocalShareKind } from "@/lib/localSharing";
import { shareBrief } from "@/lib/shareBrief";

export default function ShareLocalRecord({kind,id,title}:{kind:LocalShareKind;id:string;title:string}){
  const [status,setStatus]=useState("");
  const [fallback,setFallback]=useState("");
  if(!publicRecordId(id))return null;
  const label=kind==="place"?"Share this place":"Share this note";
  async function share(){
    const url=new URL(localRecordPath(kind,id),window.location.origin).toString();
    const result=await shareBrief(title,url);
    setFallback(result==="unavailable"?url:"");
    setStatus(result==="copied"?"Link copied.":result==="unavailable"?"Copy this link to share.":"");
  }
  return <div className="min-w-0">
    <button type="button" aria-label={label+": "+title} onClick={()=>void share()} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-[#ded9cb] bg-white px-3 text-sm font-semibold text-brief-accent hover:bg-brief-selected">
      <Share2 className="h-4 w-4 shrink-0" aria-hidden="true"/>{label}
    </button>
    {status&&<p role="status" className="mt-1 text-xs text-slate-600">{status}</p>}
    {fallback&&<input aria-label="Link to share" readOnly value={fallback} onFocus={e=>e.target.select()} className="mt-1 min-h-11 w-full rounded border p-2 text-sm"/>}
  </div>;
}
