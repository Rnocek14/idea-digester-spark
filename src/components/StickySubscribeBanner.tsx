import { useState, useEffect } from "react";
import { X } from "lucide-react";
import BriefSubscribeForm from "@/components/BriefSubscribeForm";
import { useCityConfig } from "@/hooks/useCityConfig";
import { SUBSCRIBE_SNOOZE_KEY, SUBSCRIBE_ACCEPTED_EVENT } from "@/lib/subscribeBrief";

export const StickySubscribeBanner = () => {
  const {id,city_name}=useCityConfig();
  const [visible,setVisible]=useState(false);
  const [dismissed,setDismissed]=useState(false);
  useEffect(()=>{
    try { if(Number(window.localStorage.getItem(SUBSCRIBE_SNOOZE_KEY)||0)>Date.now()){setDismissed(true);return;} }catch{}
    let shown=false;
    const scroll=()=>{
      const doc=document.documentElement;
      // Do not cover the opening briefing. Also do not cover a reader
      // who has reached the inline/footer signup or is using a form.
      const ratio=(window.scrollY+window.innerHeight)/Math.max(1,doc.scrollHeight);
      const active=document.activeElement;
      const formActive=active instanceof HTMLElement && !!active.closest("form");
      const footer=document.getElementById("subscribe")?.getBoundingClientRect();
      if(!shown&&window.scrollY>300&&ratio>=0.5&&!formActive&&(!footer||footer.top>window.innerHeight)){
        setVisible(true);shown=true;
      }
      if(footer&&footer.top<window.innerHeight)setVisible(false);
    };
    const accepted=()=>setDismissed(true);
    window.addEventListener("scroll",scroll,{passive:true});
    window.addEventListener(SUBSCRIBE_ACCEPTED_EVENT,accepted);
    return ()=>{window.removeEventListener("scroll",scroll);window.removeEventListener(SUBSCRIBE_ACCEPTED_EVENT,accepted);};
  },[]);
  const dismiss=()=>{
    setDismissed(true);
    try {window.localStorage.setItem(SUBSCRIBE_SNOOZE_KEY,String(Date.now()+7*86400000));}catch{}
  };
  if(id!=="default"||dismissed||!visible)return null;
  return (
    <aside aria-label="Newsletter signup" className="fixed inset-x-0 bottom-0 z-40 border-t border-blue-800 bg-blue-900 text-white shadow-lg">
      <div className="mx-auto flex max-w-4xl flex-col gap-2 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 sm:flex-row sm:items-center">
        <div className="flex items-center justify-between gap-3 sm:w-64 sm:shrink-0">
          <p className="font-semibold text-sm">{city_name} in your inbox</p>
          <button type="button" onClick={dismiss} aria-label="Dismiss newsletter signup" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md hover:bg-white/10"><X className="h-5 w-5"/></button>
        </div>
        <BriefSubscribeForm placement="sticky-banner" inverse onAccepted={()=>setDismissed(true)}/>
      </div>
    </aside>
  );
};
