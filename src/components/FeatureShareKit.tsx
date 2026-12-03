import {useEffect,useRef,useState} from "react";
import {Download,Image as ImageIcon,Share2} from "lucide-react";
import {useCityConfig} from "@/hooks/useCityConfig";
import {getSiteOrigin} from "@/lib/cityId";
import {FEATURE_FORMATS,featureCaption,featureFilename,renderFeatureGraphic,type FeatureFormat,type FeatureGraphicInput} from "@/lib/featureShareGraphic";
export default function FeatureShareKit({subject,headline,section,path,photoUrl}:{subject:string;headline:string;section:string;path:string;photoUrl?:string|null}){
 const city=useCityConfig(),[open,setOpen]=useState(false),[format,setFormat]=useState<FeatureFormat>("portrait"),[photo,setPhoto]=useState(false);
 const [busy,setBusy]=useState(false),[asset,setAsset]=useState<{url:string;blob:Blob;format:FeatureFormat;photoIncluded:boolean;photoRequested:boolean}|null>(null),[message,setMessage]=useState(""),[fallback,setFallback]=useState("");
 const assetUrl=useRef<string|null>(null),generation=useRef(0),alive=useRef(true);
 const input:FeatureGraphicInput={siteName:city.site_name,siteDomain:city.site_domain,cityName:city.city_name,motif:city.theme.motif,section,subject,headline,photoUrl:photoUrl??null};
 const link=new URL(path,getSiteOrigin(city.site_domain)).toString(),caption=featureCaption(input,link);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;generation.current++;if(assetUrl.current)URL.revokeObjectURL(assetUrl.current)}},[]);
 function invalidate(){generation.current++;if(assetUrl.current){URL.revokeObjectURL(assetUrl.current);assetUrl.current=null}setAsset(null);setMessage("");setBusy(false)}
 async function create(){
  if(busy)return;const token=++generation.current;setBusy(true);setMessage("");
  try{
   const result=await renderFeatureGraphic(input,format,photo);
   if(!alive.current||token!==generation.current)return;
   if(assetUrl.current)URL.revokeObjectURL(assetUrl.current);
   const url=URL.createObjectURL(result.blob);assetUrl.current=url;
   setAsset({url,blob:result.blob,format,photoIncluded:result.photoIncluded,photoRequested:photo});
   setMessage(photo&&!result.photoIncluded?"The photo could not be exported. Your text-only graphic is ready.":"Your graphic is ready to save.");
  }catch{if(alive.current&&token===generation.current)setMessage("Could not create the graphic on this device. You can still share the story link and caption.")}
  finally{if(alive.current&&token===generation.current)setBusy(false)}
 }
 async function copyCaption(){try{await navigator.clipboard.writeText(caption);setMessage("Feature caption copied.");setFallback("")}catch{setFallback(caption);setMessage("Select the caption below to copy it.")}}
 async function shareImage(){
  if(!asset)return;
  const file=new File([asset.blob],featureFilename(subject,asset.format),{type:"image/png"});
  try{
   if(navigator.canShare?.({files:[file]})&&navigator.share){await navigator.share({files:[file],title:headline,text:caption});setMessage("Share sheet completed.");return}
  }catch(err){if(err instanceof DOMException&&err.name==="AbortError")return}
  setMessage("Image sharing is unavailable on this device. Save the PNG and copy the caption instead.");
 }
 return <section aria-label="Feature sharing kit" className="mt-3 rounded-xl border border-[#d8d0bf] bg-[#f8f5ed] p-3 sm:p-4">
  <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)} className="flex min-h-11 w-full items-center justify-between gap-2 text-left text-brief-ink"><span><span className="block font-display text-lg font-bold">Show a little hometown pride</span><span className="block text-xs text-slate-600">Make a free graphic to share this feature.</span></span><ImageIcon className="h-5 w-5 shrink-0" aria-hidden="true"/></button>
  {open&&<div className="mt-3 space-y-3 border-t border-[#d8d0bf] pt-3">
   <div role="group" aria-label="Graphic format" className="grid grid-cols-3 gap-1">{(Object.entries(FEATURE_FORMATS) as [FeatureFormat,typeof FEATURE_FORMATS[FeatureFormat]][]).map(([key,size])=><button type="button" key={key} disabled={busy} aria-pressed={format===key} onClick={()=>{invalidate();setFormat(key)}} className={"min-h-11 rounded-md border px-1 text-xs font-semibold "+(format===key?"bg-brief-selected border-brief-accent text-brief-ink":"bg-white border-[#ded9cb] text-brief-accent")}>{size.label}<span className="block text-[10px] font-normal">{size.width} × {size.height}</span></button>)}</div>
   {photoUrl&&<label className="flex items-start gap-2 text-xs text-slate-700"><input type="checkbox" checked={photo} disabled={busy} onChange={e=>{invalidate();setPhoto(e.target.checked)}}/><span>Include the published photo if you have permission to reuse it on social media. Some images cannot be exported by the browser.</span></label>}
   <button type="button" disabled={busy} onClick={()=>void create()} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-brief-accent px-3 text-sm font-semibold text-white"><ImageIcon className="h-4 w-4"/>{busy?"Creating graphic…":asset?"Refresh graphic":"Create graphic"}</button>
   {asset&&<><img data-feature-graphic="true" src={asset.url} alt={section+" graphic featuring "+subject+": "+headline} className="mx-auto max-h-[480px] w-auto max-w-full rounded-md border border-[#d8d0bf] object-contain"/><div className="flex flex-wrap gap-2"><a href={asset.url} download={featureFilename(subject,asset.format)} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-[#ded9cb] bg-white px-3 text-sm font-semibold text-brief-accent"><Download className="h-4 w-4"/>Save PNG</a><button type="button" onClick={()=>void shareImage()} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-[#ded9cb] bg-white px-3 text-sm font-semibold text-brief-accent"><Share2 className="h-4 w-4"/>Share image</button></div></>}
   <button type="button" onClick={()=>void copyCaption()} className="min-h-11 rounded-md border border-[#ded9cb] bg-white px-3 text-sm font-semibold text-brief-accent">Copy feature caption</button>
   {message&&<p role="status" className="text-xs text-slate-600">{message}</p>}{fallback&&<textarea aria-label="Feature caption" readOnly rows={4} value={fallback} onFocus={e=>e.target.select()} className="w-full rounded border p-2 text-sm"/>}
   <p className="text-xs text-slate-600">Editorial feature, not an award or paid endorsement. Add the story link to your post so neighbors can read it.</p>
  </div>}
 </section>
}
