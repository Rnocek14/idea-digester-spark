import {useCallback,useMemo,useSyncExternalStore} from "react";
import {decodePlans,planKey,PLAN_CHANGE,togglePlan,type SavedPlan} from "@/lib/savedPlans";
import type {EventRow} from "@/lib/eventUtils";
const empty="[]";
function read(city:string){try{return window.localStorage.getItem(planKey(city))||empty;}catch{return empty;}}
function store(city:string,items:SavedPlan[]){
 window.localStorage.setItem(planKey(city),JSON.stringify(items));
 window.dispatchEvent(new Event(PLAN_CHANGE));
}
export function useSavedPlans(city:string){
 const subscribe=useCallback((callback:()=>void)=>{
  const change=(e:StorageEvent)=>{if(!e.key||e.key===planKey(city))callback();};
  window.addEventListener("storage",change);window.addEventListener(PLAN_CHANGE,callback);
  return ()=>{window.removeEventListener("storage",change);window.removeEventListener(PLAN_CHANGE,callback);};
 },[city]);
 const snapshot=useCallback(()=>read(city),[city]);
 const raw=useSyncExternalStore(subscribe,snapshot,()=>empty);
 const plans=useMemo(()=>decodePlans(raw),[raw]);
 const toggle=useCallback((event:Pick<EventRow,"id"|"title"|"event_date">)=>store(city,togglePlan(decodePlans(read(city)),event)),[city]);
 const remove=useCallback((id:string)=>store(city,decodePlans(read(city)).filter(p=>p.id!==id)),[city]);
 return {plans,toggle,remove};
}
