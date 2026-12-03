import {validEventDate,type EventRow} from "./eventUtils";
export type SavedPlan={id:string;title:string;date:string|null};
export const PLAN_LIMIT=100;
export const PLAN_CHANGE="brief-plans-change-v1";
export const planKey=(city:string)=>"brief-plans-v1:"+city;
export const validPlanId=(id:unknown):id is string=>typeof id==="string"&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
export function decodePlans(raw:string|null):SavedPlan[]{
 try{
  if(!raw||raw.length>80000)return [];
  const items:unknown=JSON.parse(raw);if(!Array.isArray(items))return [];
  const seen=new Set<string>();const result:SavedPlan[]=[];
  for(const p of items){
   if(!p||typeof p!=="object"||!validPlanId(p.id)||seen.has(p.id)||typeof p.title!=="string"||!p.title.trim()||p.title.length>300||!(p.date===null||validEventDate(p.date)))continue;
   result.push({id:p.id,title:p.title,date:p.date});seen.add(p.id);
   if(result.length===PLAN_LIMIT)break;
  }
  return result;
 }catch{return [];}
}
export function togglePlan(items:SavedPlan[],event:Pick<EventRow,"id"|"title"|"event_date">):SavedPlan[]{
 if(items.some(p=>p.id===event.id))return items.filter(p=>p.id!==event.id);
 if(!validPlanId(event.id)||!event.title.trim()||items.length>=PLAN_LIMIT)throw Error("Unable to save this plan. Remove an older plan and try again.");
 return [...items,{id:event.id,title:event.title.trim().slice(0,300),date:validEventDate(event.event_date)?event.event_date:null}];
}
