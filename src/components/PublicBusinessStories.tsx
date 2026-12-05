import {useQuery} from "@tanstack/react-query";
import {Link} from "@/lib/router-compat";
import {useCityConfig} from "@/hooks/useCityConfig";
import {getSiteOrigin} from "@/lib/cityId";
import {useState} from "react";
import {publicRecordId,localRecordPath,businessStorySharePath} from "@/lib/localSharing";
import {businessStoryPath,fetchPublicBusinessStories,BUSINESS_STORY_LABELS,type PublicBusinessStory} from "@/lib/publicBusinessStories";
import {shareBrief} from "@/lib/shareBrief";
import {usePageView} from "@/lib/trackStoryEvent";
import FeatureShareKit from "@/components/FeatureShareKit";
function StoryShare({story}:{story:PublicBusinessStory}){
 const [status,setStatus]=useState(""),[fallback,setFallback]=useState("");
 const city=useCityConfig(),url=new URL(businessStorySharePath(story.id),getSiteOrigin(city.site_domain)).toString();
 async function share(){
  const outcome=await shareBrief(story.headline,url);
  setStatus(outcome==="copied"?"Story link copied.":outcome==="unavailable"?"Copy this story link.":"");setFallback(outcome==="unavailable"?url:"");
 }
 async function caption(){
  const text=story.headline+" — "+story.business_name+". Read the story in the "+city.site_name+"! "+url;
  try{await navigator.clipboard.writeText(text);setStatus("Share caption copied.");setFallback("")}catch{setStatus("Copy the caption below.");setFallback(text)}
 }
 return <div className="space-y-2"><div className="flex flex-wrap gap-2"><button type="button" onClick={()=>void share()} className="min-h-11 rounded-md bg-brief-accent px-3 text-sm font-semibold text-white">Share this story</button><button type="button" onClick={()=>void caption()} className="min-h-11 rounded-md border border-[#ded9cb] px-3 text-sm font-semibold text-brief-accent">Copy share caption</button></div>{status&&<p role="status" className="text-xs text-slate-600">{status}</p>}{fallback&&<textarea aria-label="Copy share text" readOnly rows={3} value={fallback} onFocus={e=>e.target.select()} className="w-full rounded border p-2 text-sm"/>}</div>
}
function StoryNext({pilot,cityName}:{pilot:boolean;cityName:string}){
 return <aside aria-label="Keep exploring your community" className="rounded-xl border border-[#ded9cb] bg-[#fffdf8] p-4 sm:p-5 space-y-3"><h2 className="font-display text-xl font-bold text-brief-ink">More of {cityName}</h2><p className="text-sm text-slate-700">Find out what is happening around town, make plans, and discover more local stories.</p><div className="flex flex-wrap gap-2"><Link to="/" className="inline-flex min-h-11 items-center rounded-md bg-brief-accent px-3 text-sm font-semibold text-white">Read today's Brief</Link><Link to="/events" className="inline-flex min-h-11 items-center rounded-md border border-[#ded9cb] px-3 text-sm font-semibold text-brief-accent">Find things to do</Link>{pilot&&<Link to="/#subscribe" className="inline-flex min-h-11 items-center rounded-md border border-[#ded9cb] px-3 text-sm font-semibold text-brief-accent">Get the free weekly email</Link>}</div></aside>
}
export default function PublicBusinessStories({storyParam,businessId}:{storyParam?:string|null;businessId?:string}){
 const city=useCityConfig(),id=publicRecordId(storyParam),focused=storyParam!==undefined&&storyParam!==null;
 const query=useQuery({queryKey:["public-business-stories",city.id,id,businessId],enabled:!focused||!!id,queryFn:()=>fetchPublicBusinessStories(city.id,id||undefined,businessId),staleTime:60000,retry:1});
 const rows=(query.data||[]).filter(s=>(!focused||s.id===id)&&(!businessId||s.business_id===businessId));
 usePageView({pillar:"business",entityType:"business_story",entityId:id,enabled:focused&&!!rows.length});
 if(businessId&&!rows.length)return null;
 return <section id="main-street" aria-label="Published business stories" className="mt-5 scroll-mt-24">
 {focused?(rows.length?<p className="text-sm font-semibold text-brief-accent">From Main Street</p>:<h1 className="font-display text-2xl font-bold text-brief-ink">A story from Main Street</h1>):<h2 className="font-display text-2xl font-bold text-brief-ink">{businessId?"Stories about this business":"From Main Street"}</h2>}
 {focused&&<Link to={businessStoryPath()} className="inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent">← All business stories</Link>}
 {query.isLoading?<p className="mt-2 text-sm text-slate-600">Loading stories…</p>:query.isError?<p role="status" className="mt-2 text-sm">Stories temporarily unavailable. <button type="button" className="min-h-11 underline" onClick={()=>void query.refetch()}>Try again</button></p>:rows.length===0?<p className="mt-3 rounded-lg bg-brief-selected p-3 text-sm text-slate-700">{focused?"This story is unavailable or no longer published.":"No published stories yet. Local business owners are welcome to share what’s new."}</p>:<div className="mt-3 grid gap-3">{rows.map(story=><article key={story.id} className="space-y-3 rounded-xl border border-[#ded9cb] bg-[#fffdf8] p-4 sm:p-5"><p className="text-xs text-brief-accent">{BUSINESS_STORY_LABELS[story.story_type||""]||"Local business"} · {story.business_name} · {String(story.published_at).slice(0,10)}</p>{focused?<h1 className="font-display text-3xl sm:text-4xl font-bold text-brief-ink">{story.headline}</h1>:<h3 className="font-display text-xl font-semibold text-brief-ink"><Link to={businessStoryPath(story.id)}>{story.headline}</Link></h3>}{focused&&story.photo_url&&<img src={story.photo_url} loading="lazy" referrerPolicy="no-referrer" alt="" className="max-h-80 w-full rounded-md object-cover" onError={e=>{e.currentTarget.hidden=true}}/>}<p className={"whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700 "+(focused?"":"line-clamp-3")}>{story.body}</p>{focused&&story.source_citation&&<p className="text-xs text-slate-600">Source: {story.source_citation}</p>}{!focused&&<Link to={businessStoryPath(story.id)} className="inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent">Read the story →</Link>}{story.business_id&&<Link to={localRecordPath("place",story.business_id)} className="block py-2 text-sm font-semibold text-brief-accent">Find {story.business_name} in the directory →</Link>}<StoryShare story={story}/>{focused&&<FeatureShareKit key={story.id} subject={story.business_name} headline={story.headline} section={BUSINESS_STORY_LABELS[story.story_type||""]||"From Main Street"} path={businessStorySharePath(story.id)} photoUrl={story.photo_url}/>}</article>)}</div>}
 {focused&&rows.length>0&&<div className="mt-4"><StoryNext pilot={city.id==="default"} cityName={city.city_name}/></div>}
 {city.id==="default"&&!businessId&&!focused&&<Link to="/submit?kind=tip&topic=business" className="mt-4 inline-flex min-h-11 items-center rounded-md bg-brief-accent px-3 text-sm font-semibold text-white">Share your business update — free</Link>}
 </section>
}
