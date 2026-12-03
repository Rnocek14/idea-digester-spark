import {useState,useEffect} from "react";
import {Heart} from "lucide-react";
import {useLocalKeeps} from "@/hooks/useLocalKeeps";
import {publicRecordId} from "@/lib/localSharing";
export default function FavoritePlaceButton({cityId,id,name}:{cityId:string;id:string;name:string}){
 const {keeps,toggle}=useLocalKeeps(cityId),[error,setError]=useState(""),[ready,setReady]=useState(false);
 useEffect(()=>setReady(true),[]);
 if(!publicRecordId(id))return null;
 const saved=keeps.places.includes(id.toLowerCase());
 return <div><button type="button" disabled={!ready} aria-pressed={saved} aria-label={(saved?"Remove favorite: ":"Save favorite: ")+name} onClick={()=>{try{toggle("places",id);setError("")}catch{setError("Unable to save on this device. Try again.")}}} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-[#ded9cb] bg-white px-3 text-sm font-semibold text-brief-accent hover:bg-brief-selected"><Heart aria-hidden="true" className={"h-4 w-4 "+(saved?"fill-[#9b5948] text-[#9b5948]":"")}/>{saved?"Saved to favorites":"Save favorite"}</button>{error&&<p role="alert" className="mt-1 text-xs text-amber-800">{error}</p>}</div>
}
