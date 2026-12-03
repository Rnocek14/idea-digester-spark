import {addCalendarDays,weekendBounds} from "./briefEditorial";
import {eventGuide,isMusicListing,venueKey} from "./eventGuide";
import {getMetaField,type EventRow} from "./eventUtils";
export const DATE_FILTERS=[{value:"all",label:"All dates"},{value:"today",label:"Today"},{value:"weekend",label:"This weekend"},{value:"week",label:"Next 7 days"}] as const;
export const TOPIC_FILTERS=[{value:"all",label:"Everything"},{value:"music",label:"Live music"},{value:"dining",label:"Food & drink"},{value:"family",label:"Family"},{value:"community",label:"Community"},{value:"arts",label:"Arts & culture"},{value:"outdoors",label:"Outdoors"}] as const;
export type DiscoveryFilter={when:string;topic:string;geo:string;venue:string;q:string};
export function readDiscoveryFilters(params:URLSearchParams):DiscoveryFilter{
 const when=params.get("when")||"all",topic=params.get("category")||"all",geo=params.get("geo")||"all";
 return {when:DATE_FILTERS.some(x=>x.value===when)?when:"all",topic:TOPIC_FILTERS.some(x=>x.value===topic)?topic:"all",geo:["all","local","area"].includes(geo)?geo:"all",venue:(params.get("venue")||"").replace(/[^a-z0-9]/g,"").slice(0,120),q:(params.get("q")||"").slice(0,100)};
}
function terms(value:string){return value.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();}
export function matchesTopic(e:EventRow,topic:string){
 if(topic==="all")return true;
 if(topic==="music")return isMusicListing(e);
 const c=(e.category||"").toLowerCase();
 const m=e.metadata&&typeof e.metadata==="object"&&!Array.isArray(e.metadata)?e.metadata as Record<string,unknown>:{};
 const tags=[c,...(Array.isArray(m["verticals"])?m["verticals"]:[]),...(Array.isArray(m["content_tags"])?m["content_tags"]:[])].filter((v):v is string=>typeof v==="string").map(v=>v.toLowerCase());
 const groups:Record<string,string[]>={dining:["dining","food","eats","restaurant"],family:["family","kids","family-friendly"],community:["community","civic","fundraiser"],arts:["art","arts","culture","museum","theater","theatre"],outdoors:["outdoors","outdoor","recreation","nature","sports"]};
 if(tags.some(t=>(groups[topic]||[]).includes(t)))return true;
 // Explicit event-title terms, not inferred audience suitability.
 return topic==="dining"&&/\b(fish fry|brunch|dinner|food festival|tasting|happy hour)\b/i.test(e.title);
}
export function matchesDiscovery(e:EventRow,f:DiscoveryFilter,today:string){
 if(!e.event_date||e.event_date<today)return false;
 const w=weekendBounds(today);
 if(f.when==="today"&&e.event_date!==today)return false;
 if(f.when==="weekend"&&(e.event_date<w.friday||e.event_date>w.sunday))return false;
 if(f.when==="week"&&e.event_date>addCalendarDays(today,6))return false;
 if(f.geo==="local"&&e.geo_tier!==1||f.geo==="area"&&e.geo_tier!==2)return false;
 if(f.venue&&venueKey(e)!==f.venue)return false;
 if(!matchesTopic(e,f.topic))return false;
 const g=eventGuide(e),haystack=terms([g.title,g.venue,g.performer,e.geo_label,getMetaField(e.metadata,"address")].filter(Boolean).join(" "));
 return terms(f.q).split(" ").filter(Boolean).every(word=>haystack.includes(word));
}
