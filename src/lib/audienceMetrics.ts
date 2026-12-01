export type ReadingEvent={session_id:string|null;occurred_at:string;path:string|null;event_type:string;entity_type?:string|null;metadata?:unknown};
export function readingMetrics(rows:readonly ReadingEvent[]){
 const browsers=new Map<string,{days:Set<string>;reads:number;question:boolean}>();
 const fmt=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"});
 for(const row of rows){
   if(!row.session_id||["ssr","anon"].includes(row.session_id)||!Number.isFinite(Date.parse(row.occurred_at)))continue;
   const existing=browsers.get(row.session_id)||{days:new Set<string>(),reads:0,question:false};
   existing.days.add(fmt.format(new Date(row.occurred_at)));
   if(row.event_type==="detail_read_complete")existing.reads++;
   if(row.entity_type==="community_question"&&row.event_type==="homepage_click")existing.question=true;
   browsers.set(row.session_id,existing);
 }
 let returning=0,engaged=0,question=0;
 for(const browser of browsers.values()){
   if(browser.days.size>=2)returning++;
   if(browser.reads>0)engaged++;
   if(browser.question)question++;
 }
 return {browsers:browsers.size,returning,engaged,question,returningPct:browsers.size?Math.round(100*returning/browsers.size):null};
}
