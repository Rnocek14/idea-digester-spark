import { Mail } from "lucide-react";
import BriefSubscribeForm from "@/components/BriefSubscribeForm";
import { useCityConfig } from "@/hooks/useCityConfig";

export const InlineSubscribeCTA = () => {
  const {id,city_name}=useCityConfig();
  if(id!=="default")return null;
  return (
    <aside className="col-span-full my-4 rounded-md border border-slate-200 bg-gradient-to-r from-stone-50 to-blue-50/40 p-4 sm:p-5">
      <div className="mb-3 flex items-start gap-3">
        <Mail className="mt-0.5 h-5 w-5 shrink-0 text-blue-800" aria-hidden="true"/>
        <div><p className="font-display text-lg font-semibold text-slate-900">{city_name}, delivered.</p><p className="text-sm text-slate-600">Make weekend plans without having to look for them.</p></div>
      </div>
      <BriefSubscribeForm placement="inline-feed"/>
    </aside>
  );
};
