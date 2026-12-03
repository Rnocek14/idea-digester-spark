import {describe,it,expect} from "vitest";
import {decodePlans,planKey,togglePlan,PLAN_LIMIT} from "./savedPlans";
const first={id:"11111111-1111-4111-8111-111111111111",title:"Holiday concert",event_date:"2026-12-03"};
describe("browser-local plans",()=>{
 it("saves once and removes on a second action",()=>{const items=togglePlan([],first);expect(items).toEqual([{id:first.id,title:first.title,date:first.event_date}]);expect(togglePlan(items,first)).toEqual([]);});
 it("isolates storage by city and rejects invalid stored data",()=>{expect(planKey("default")).not.toBe(planKey("other"));expect(decodePlans("broken")).toEqual([]);expect(decodePlans(JSON.stringify([{id:"bad",title:"x",date:null},{id:first.id,title:"x",date:"2026-02-30"}]))).toEqual([]);});
 it("does not retain duplicate or unlimited records",()=>{const a={id:first.id,title:first.title,date:first.event_date};expect(decodePlans(JSON.stringify([a,a]))).toEqual([a]);const full=Array.from({length:PLAN_LIMIT},(_,i)=>({...a,id:"22222222-2222-4222-8222-"+String(i).padStart(12,"0")}));expect(()=>togglePlan(full,first)).toThrow();});
});
