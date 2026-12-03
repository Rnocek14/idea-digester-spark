import {useCallback,useMemo,useSyncExternalStore} from "react";
import {decodeKeeps,keepsKey,KEEPS_CHANGE,toggleKeep,type Keeps} from "@/lib/communityTraditions";
const empty="{}";
function read(city:string){try{return window.localStorage.getItem(keepsKey(city))||empty}catch{return empty}}
export function useLocalKeeps(city:string){
 const subscribe=useCallback((cb:()=>void)=>{
  const change=(e:StorageEvent)=>{if(!e.key||e.key===keepsKey(city))cb()};
  window.addEventListener("storage",change);window.addEventListener(KEEPS_CHANGE,cb);
  return ()=>{window.removeEventListener("storage",change);window.removeEventListener(KEEPS_CHANGE,cb)};
 },[city]);
 const snapshot=useCallback(()=>read(city),[city]);
 const raw=useSyncExternalStore(subscribe,snapshot,()=>empty);
 const keeps=useMemo(()=>decodeKeeps(raw,city),[raw,city]);
 const toggle=useCallback((kind:keyof Keeps,id:string)=>{
  const next=toggleKeep(decodeKeeps(read(city),city),city,kind,id);
  window.localStorage.setItem(keepsKey(city),JSON.stringify(next));
  window.dispatchEvent(new Event(KEEPS_CHANGE));
 },[city]);
 return {keeps,toggle};
}
