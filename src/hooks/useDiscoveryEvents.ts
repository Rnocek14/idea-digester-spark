import {useQuery} from "@tanstack/react-query";
import {useCityConfig} from "@/hooks/useCityConfig";
import {supabase} from "@/integrations/supabase/client";
import {addCalendarDays,briefDate} from "@/lib/briefEditorial";
import {dedupeEvents} from "@/lib/eventDedupe";
import {canShowEvent,recurringDays,isMusicListing} from "@/lib/eventGuide";
import {validTimezone,type EventRow} from "@/lib/eventUtils";
export const DISCOVERY_COLUMNS="id, title, summary, category, event_date, event_time, performer, original_url, geo_tier, geo_label, metadata, content, source:sources(name)" as const;
export function discoveryToday(city:{id:string;timezone?:string|undefined},now=new Date()){
 const zone=validTimezone(city.timezone);
 if(!zone)return briefDate(city.id,now);
 const parts=new Intl.DateTimeFormat("en-US",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
 return ["year","month","day"].map(key=>parts.find(x=>x.type===key)?.value||"").join("-");
}
export function useDiscoveryEvents(){
 const city=useCityConfig(),today=discoveryToday(city);
 const query=useQuery({queryKey:["events-page",city.id,today],queryFn:async()=>{
  const {data,error}=await supabase.from("content_queue").select(DISCOVERY_COLUMNS)
    .eq("city_id",city.id).gte("geo_tier",1).lte("geo_tier",2)
    .in("status",["auto_published","published"]).in("safety_level",["safe","soft_sensitive"])
    .gte("event_date",today).lte("event_date",addCalendarDays(today,60))
    .order("event_date",{ascending:true}).order("event_time",{ascending:true,nullsFirst:false}).limit(500);
  if(error)throw error;
  return dedupeEvents(((data||[]) as EventRow[]).filter(e=>canShowEvent(e,city.id)));
 },staleTime:5*60_000});
 return {...query,city,today};
}
export function useRecurringDiscovery(){
 const city=useCityConfig();
 return useQuery({queryKey:["discovery-recurring",city.id],queryFn:async()=>{
  const {data,error}=await supabase.from("content_queue").select(DISCOVERY_COLUMNS)
   .eq("city_id",city.id).gte("geo_tier",1).lte("geo_tier",2)
   .in("status",["auto_published","published"]).in("safety_level",["safe","soft_sensitive"])
   .is("event_date",null).contains("metadata",{verticals:["nightlife"]}).order("created_at",{ascending:false}).limit(100);
  if(error)throw error;
  return ((data||[]) as EventRow[]).filter(e=>recurringDays(e.metadata).length&&isMusicListing(e)&&canShowEvent(e,city.id));
 },staleTime:5*60_000});
}

/** Resolve saved IDs directly, not through the deduped or date-limited browse results. */
export function useSavedDiscovery(cityId:string,ids:readonly string[]){
 const keys=[...new Set(ids)].sort().slice(0,100);
 return useQuery({queryKey:["saved-discovery",cityId,keys],enabled:keys.length>0,queryFn:async()=>{
  const {data,error}=await supabase.from("content_queue").select(DISCOVERY_COLUMNS)
   .eq("city_id",cityId).in("id",keys).gte("geo_tier",1).lte("geo_tier",2)
   .in("status",["auto_published","published"]).in("safety_level",["safe","soft_sensitive"]).limit(100);
  if(error)throw error;
  return ((data||[]) as EventRow[]).filter(e=>canShowEvent(e,cityId));
 },staleTime:60_000});
}
