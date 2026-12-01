import BriefSubscribeForm from "@/components/BriefSubscribeForm";
import { useCityConfig } from "@/hooks/useCityConfig";

export function GuideNewsletterCTA() {
  const {id,city_name}=useCityConfig();
  if(id!=="default")return null;
  return (
    <aside className="my-10 rounded-md border-l-4 border-blue-600 bg-blue-50/40 p-5">
      <p className="text-[10px] font-mono uppercase tracking-widest text-blue-700">The Brief, in your inbox</p>
      <p className="text-slate-800 mt-2 mb-3 text-base leading-relaxed">Stay connected to {city_name} with local stories and weekend plans.</p>
      <BriefSubscribeForm placement="guide"/>
    </aside>
  );
}
