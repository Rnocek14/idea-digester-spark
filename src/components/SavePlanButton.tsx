import {useState} from "react";
import {Bookmark,Check} from "lucide-react";
import {Button} from "@/components/ui/button";
import {useSavedPlans} from "@/hooks/useSavedPlans";
import type {EventRow} from "@/lib/eventUtils";
export default function SavePlanButton({cityId,event,compact=false}:{cityId:string;event:EventRow;compact?:boolean}){
 const {plans,toggle}=useSavedPlans(cityId);
 const saved=plans.some(p=>p.id===event.id);
 const [error,setError]=useState("");
 return <div className={compact?"shrink-0":"space-y-1"}>
  <Button variant={saved?"secondary":"outline"} size="sm" type="button" aria-pressed={saved}
   aria-label={(saved?"Remove saved event: ":"Save event: ")+event.title}
   className={compact?"min-h-11 min-w-11 p-2":"min-h-11"}
   onClick={()=>{try{toggle(event);setError("");}catch{setError("Could not save on this device.");}}}>
   {saved?<Check className="h-4 w-4"/>:<Bookmark className="h-4 w-4"/>}
   {!compact&&<span className="ml-2">{saved?"Saved to My Plans":"Save to My Plans"}</span>}
  </Button>
  {error&&<p role="alert" className="text-xs text-amber-800 max-w-32">{error}</p>}
 </div>;
}
