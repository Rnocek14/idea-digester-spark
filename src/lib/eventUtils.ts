import type { Json } from "@/integrations/supabase/types";
import { canonicalVenue } from "./eventDedupe";

export type EventRow = {
  id: string;
  title: string;
  summary?: string | null | undefined;
  content_website?: string | null | undefined;
  content_lg_base?: string | null | undefined;
  category: string | null;
  event_date: string | null;
  event_time: string | null;
  performer?: string | null | undefined;
  original_url: string | null;
  image_url?: string | null | undefined;
  geo_tier?: number | null | undefined;
  geo_label?: string | null | undefined;
  metadata?: Json | null | undefined;
  content?: string | null | undefined;
  source?: { name?: string | null } | null | undefined;
};

export const getMetaField = (
  metadata: Json | null | undefined,
  field: string,
): string | undefined => {
  if (metadata && typeof metadata === "object" && !Array.isArray(metadata)) {
    const value = (metadata as Record<string, unknown>)[field];
    return typeof value === "string" ? value : undefined;
  }
  return undefined;
};

export const extractVenue = (event: Pick<EventRow,"title"|"metadata"> & Partial<EventRow>): string => {
 const explicit=getMetaField(event.metadata,"venue")||getMetaField(event.metadata,"location");
 if(explicit?.trim())return explicit.trim();
 const match=event.title.match(/\s(?:at|@)\s+(.+?)(?:\s+[-–—]\s+|$)/i);
 if(match?.[1]?.trim())return match[1].trim();
 if(event.id&&event.event_date!==undefined&&canonicalVenue({...event,id:event.id,event_date:event.event_date})==="pier290")return "PIER 290";
 return "";
};
export const getShortTitle=(event:Pick<EventRow,"title">):string=>event.title.trim();

export function knownEventStart(value:string|null|undefined):string|null{
 if(!value)return null;
 const m=value.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?$/i);
 if(!m)return null;
 let h=Number(m[1]);const min=Number(m[2]),period=m[4]?.toLowerCase();
 if(min>59||h>23||Number(m[3]||0)>59||(period&&(h<1||h>12)))return null;
 if(period)h=h%12+(period==="pm"?12:0);
 else if(m[1]!.length===1)return null; // ambiguous scraped hour; no guessed AM/PM
 return String(h).padStart(2,"0")+":"+String(min).padStart(2,"0");
}
export const formatEventTime=(value:string|null|undefined):string=>{
 const start=knownEventStart(value);if(!start)return "";
 const h=Number(start.slice(0,2));return (h%12||12)+":"+start.slice(3)+" "+(h>=12?"PM":"AM");
};

export const categoryEmoji = (category: string | null): string => {
  const c = (category || "").toLowerCase();
  if (c.includes("music") || c.includes("entertainment")) return "🎵";
  if (c.includes("family")) return "👨‍👩‍👧‍👦";
  if (c.includes("nightlife")) return "🌙";
  if (c.includes("outdoor")) return "🌲";
  if (c.includes("dining") || c.includes("food")) return "🍽️";
  if (c.includes("shopping")) return "🛍️";
  if (c.includes("sports")) return "⚽";
  if (c.includes("civic")) return "🏛️";
  if (c.includes("arts") || c.includes("art")) return "🎨";
  return "🎉";
};

/** YYYY-MM-DD in local time (avoids UTC off-by-one). */
export const localDateStr = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const friendlyDayLabel = (dateStr: string): string => {
  // Parse as local date (treat YYYY-MM-DD as local, not UTC)
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y!, (m || 1) - 1, d || 1);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays > 1 && diffDays < 7) {
    return date.toLocaleDateString([], { weekday: "long" });
  }
  return date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
};

export const formatFullDate = (dateStr: string): string => {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y!, (m || 1) - 1, d || 1);
  return date.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
};

function icsText(value:string):string{
 return value.replace(/\\/g,"\\\\").replace(/\r?\n/g,"\\n").replace(/\r/g,"").replace(/;/g,"\\;").replace(/,/g,"\\,");
}
export function validEventDate(value:string|null|undefined):value is string{
 if(!value||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const d=new Date(value+"T00:00:00Z");
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;
}
export function validTimezone(value:string|undefined|null):string|null{
 if(!value||!/^[A-Za-z0-9_+\-/]{1,80}$/.test(value))return null;
 try{new Intl.DateTimeFormat("en-US",{timeZone:value});return value;}catch{return null;}
}
/** Preserve a known start; never invent a duration or start time. */
export const buildIcs=(event:EventRow,timezone?:string,publicUrl?:string):string=>{
 if(!validEventDate(event.event_date))return "";
 const day=event.event_date.replace(/-/g,""),start=knownEventStart(event.event_time),zone=validTimezone(timezone);
 const timed=!!start&&!!zone;
 const stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
 const venue=extractVenue(event);
 const desc=timed?"Listed start. End time not supplied; confirm with organizer.":"Date reminder only. Confirm the start time and timezone with the organizer.";
 const url=publicUrl&&/^https:\/\/[^\/\s]+\/events\/[A-Za-z0-9%_-]+$/.test(publicUrl)?publicUrl:"";
 return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Brief Network//Events//EN","CALSCALE:GREGORIAN","BEGIN:VEVENT",
  "UID:"+icsText(event.id)+"@brief-network","DTSTAMP:"+stamp,
  timed?"DTSTART;TZID="+zone+":"+day+"T"+start!.replace(":","")+"00":"DTSTART;VALUE=DATE:"+day,
  "SUMMARY:"+icsText(event.title),venue?"LOCATION:"+icsText(venue):"","DESCRIPTION:"+icsText(desc),url?"URL:"+url:"","END:VEVENT","END:VCALENDAR"
 ].filter(Boolean).join("\r\n")+"\r\n";
};
export const downloadIcs=(event:EventRow,timezone?:string,publicUrl?:string)=>{
 const ics=buildIcs(event,timezone,publicUrl);if(!ics)return;
 const blob=new Blob([ics],{type:"text/calendar;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download=event.title.replace(/[^a-z0-9]+/gi,"-").toLowerCase().substring(0,50)+".ics";
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
};

export const EVENT_CATEGORIES = [
  { value: "all", label: "All" },
  { value: "events", label: "Events" },
  { value: "community", label: "Community" },
  { value: "entertainment", label: "Music & Arts" },
  { value: "dining", label: "Food & Drink" },
  { value: "nightlife", label: "Nightlife" },
  { value: "civic", label: "Civic" },
] as const;