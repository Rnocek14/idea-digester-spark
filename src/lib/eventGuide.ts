import { formatFullDate, formatEventTime, extractVenue, getMetaField, validEventDate, type EventRow } from "./eventUtils";
import { canonicalVenue } from "./eventDedupe";
import { isPublishableLocalEvent } from "./briefEditorial";
import { storyPath } from "./slug";
const weekdays=["monday","tuesday","wednesday","thursday","friday","saturday","sunday"];
export function recurringDays(metadata:unknown):string[]{
 const m=metadata&&typeof metadata==="object"&&!Array.isArray(metadata)?metadata as Record<string,unknown>:{};
 const days=Array.isArray(m["recurring_days"])?m["recurring_days"].map(x=>typeof x==="string"?x.trim().toLowerCase():""):[];
 return weekdays.filter(d=>days.includes(d));
}
export function sourceLink(raw:string|null|undefined):string|null{
 if(!raw)return null;
 try{const u=new URL(raw);return ["https:","http:"].includes(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
export const eventPath=(id:string)=>"/events/"+encodeURIComponent(id);
export function discoveryPath(item:{id:string;title:string;event_date?:string|null|undefined}){
 return item.event_date?eventPath(item.id):storyPath(item.id,item.title);
}
export const venueKey=(event:EventRow)=>canonicalVenue(event);
export function venueCalendarPath(event:EventRow){const key=venueKey(event);return key?"/events?venue="+encodeURIComponent(key):"/events";}
export function isMusicListing(event:Pick<EventRow,"title"|"category"|"metadata"|"performer">){
 const m=event.metadata&&typeof event.metadata==="object"&&!Array.isArray(event.metadata)?event.metadata as Record<string,unknown>:{};
 const tags=[...(Array.isArray(m["verticals"])?m["verticals"]:[]),...(Array.isArray(m["content_tags"])?m["content_tags"]:[])];
 return /^(music|nightlife)$/i.test(event.category||"")||tags.some(t=>typeof t==="string"&&/^(nightlife|live.music|music)$/i.test(t))||
 /\b(live music|live entertainment|concert|karaoke|open mic|dj set|trivia night|acoustic performance|jazz night)\b/i.test(event.title)||
 (!!event.performer&&event.title.toLowerCase().includes(event.performer.toLowerCase()+" @ "));
}
export function canShowEvent(event:EventRow,cityId:string){
 if(!event.title.trim()||/\b(cancelled|canceled|postponed|rescheduled)\b/i.test(event.title))return false;
 if(event.event_date)return validEventDate(event.event_date)&&isPublishableLocalEvent(event,cityId);
 return recurringDays(event.metadata).length>0&&isMusicListing(event);
}
export function hasDateEvidence(event:EventRow){return validEventDate(event.event_date)&&getMetaField(event.metadata,"original_event_date")===event.event_date;}
function cleanFact(s:string|undefined|null,max=180){
 const text=(s||"").replace(/[\r\n\t]+/g," ").trim();
 return text&&text.length<=max&&!/[<>]/.test(text)?text:"";
}
export function eventGuide(event:EventRow){
 const title=cleanFact(event.title,300)||"Local event",venue=cleanFact(extractVenue(event));
 const date=validEventDate(event.event_date)?formatFullDate(event.event_date):"",time=formatEventTime(event.event_time);
 const recurring=recurringDays(event.metadata),music=isMusicListing(event),performer=cleanFact(event.performer,100);
 // Importers sometimes put arbitrary prose in performer. Require title support.
 const namedPerformer=music&&performer&&performer.toLowerCase()!==title.toLowerCase()&&performer.toLowerCase()!==venue.toLowerCase()&&title.toLowerCase().includes(performer.toLowerCase())?performer:"";
 const subject=namedPerformer?namedPerformer+(venue?" is listed to perform at "+venue:" is listed to perform"):title+(venue&&!title.toLowerCase().includes(venue.toLowerCase())?" is listed at "+venue:" is on the local calendar");
 const lead=subject+(date?" on "+date:recurring.length?" on a recurring schedule":"")+".";
 return {title,venue,date,time,recurring,music,performer:namedPerformer,lead,
 price:cleanFact(getMetaField(event.metadata,"admission")||getMetaField(event.metadata,"price"),100),
 address:cleanFact(getMetaField(event.metadata,"address"),180),
 source:sourceLink(event.original_url),dateVerified:hasDateEvidence(event)};
}
