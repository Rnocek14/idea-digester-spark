import {useQuery} from "@tanstack/react-query";
import {Link} from "@/lib/router-compat";
import {useCityConfig} from "@/hooks/useCityConfig";
import {businessStoryPath,BUSINESS_STORY_LABELS,fetchPublicBusinessStories} from "@/lib/publicBusinessStories";
export default function BusinessStoryBlock(){
 const city=useCityConfig();
 const stories=useQuery({queryKey:["public-business-stories",city.id],queryFn:()=>fetchPublicBusinessStories(city.id),staleTime:300000,retry:1});
 const story=stories.data?.find(s=>Date.parse(s.published_at)>=Date.now()-7*86400000);
 return <aside aria-label="From Main Street" className="mb-5 rounded-xl border border-[#ded9cb] bg-[#fffdf8] p-4 sm:p-5">
 <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-xl font-bold text-brief-ink">From Main Street</h2><Link to={businessStoryPath()} className="inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent hover:underline">All business stories →</Link></div>
 {story?<><p className="text-xs text-brief-accent">{BUSINESS_STORY_LABELS[story.story_type||""]||"Local business"} · {story.business_name}</p><Link to={businessStoryPath(story.id)} className="mt-1 block font-display text-lg font-semibold text-brief-ink hover:underline">{story.headline}</Link><p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-700">{story.body}</p><Link to={businessStoryPath(story.id)} className="inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent">Read and share →</Link></>:<p className="text-sm text-slate-600">{stories.isPending?"Checking Main Street…":stories.isError?"Business stories temporarily unavailable.":"New openings, local faces and little things worth celebrating. Have something happening at your business?"}</p>}
 {city.id==="default"&&<Link to="/submit?kind=tip&topic=business" className="mt-2 inline-flex min-h-11 items-center rounded-md border border-[#ded9cb] bg-white px-3 text-sm font-semibold text-brief-accent">Tell your business's story</Link>}
 </aside>
}
