import {Camera,ArrowRight} from "lucide-react";
import {Link} from "@/lib/router-compat";
import {useCityConfig} from "@/hooks/useCityConfig";
import {briefDate} from "@/lib/briefEditorial";
import {townPhotoOfDay,townThenNow} from "@/lib/townAtmosphere";
import TownPhoto from "./TownPhoto";
export default function TownPhotoTraditions(){
 const city=useCityConfig(),photo=townPhotoOfDay(city.id,briefDate(city.id)),pair=townThenNow(city.id);
 if(!photo&&!pair)return null;
 return <section id="town-photos" aria-label="Local photographs and then and now" className="mb-5 scroll-mt-24 rounded-xl border border-[#ded9cb] bg-[#fffdf8] p-4 sm:p-5">
  {photo&&<><h2 className="flex items-center gap-2 font-display text-xl font-bold text-brief-ink"><Camera className="h-5 w-5 text-brief-secondary"/>Photo of the day</h2><p className="my-2 text-sm text-slate-600">A rotating photograph from our local collection. The caption shows when it was taken.</p><TownPhoto photo={photo} key={photo.id}/></>}
  {pair&&<details className="mt-4 border-t border-[#e3ded2] pt-3"><summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 font-display text-lg font-semibold text-brief-ink">Then &amp; Now · Yerkes Observatory <ArrowRight className="h-4 w-4 shrink-0"/></summary><p className="mb-3 text-sm text-slate-600">Two dated views of the same landmark, from different viewpoints. Not a live photograph.</p><div className="grid gap-3 sm:grid-cols-2"><TownPhoto photo={pair.historical}/><TownPhoto photo={pair.recent}/></div></details>}
  <Link to="/submit?kind=tip&topic=photo" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent hover:underline">Suggest a photograph or share a memory →</Link>
 </section>
}
