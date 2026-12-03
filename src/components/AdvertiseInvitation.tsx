import {Link} from "@/lib/router-compat";
import {useCityConfig} from "@/hooks/useCityConfig";
export default function AdvertiseInvitation(){
 const city=useCityConfig();
 return <aside aria-label="Advertising opportunities" className="my-5 rounded-xl border border-[#ded9cb] bg-[#fffdf8] p-4 sm:p-5">
  <p className="text-xs font-semibold uppercase tracking-wider text-brief-accent">For businesses</p>
  <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
   <div className="min-w-0 flex-1"><h2 className="font-display text-lg font-bold text-brief-ink">Grow with your local community</h2><p className="mt-1 text-sm text-slate-600">Free community stories, clearly labeled advertising, and website & marketing service inquiries with {city.site_name}.</p></div>
   <Link to="/advertise" className="inline-flex min-h-11 shrink-0 items-center rounded-md border border-[#ded9cb] bg-white px-3 text-sm font-semibold text-brief-accent hover:bg-brief-selected">For businesses →</Link>
  </div>
 </aside>
}
