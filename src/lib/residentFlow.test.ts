import {describe,it,expect} from "vitest";
import {residentAgenda,diningMatches} from "./residentFlow";
import {matchesDiscovery,readDiscoveryFilters} from "./discoveryFilters";
import type {EventRow} from "./eventUtils";
const row=(id:string,title:string,date:string,time:string|null):EventRow=>({id,title,event_date:date,event_time:time,category:"events",original_url:"https://example.test",metadata:{venue:"Lakefront Hall"}});
describe("resident journeys",()=>{
 const today="2026-12-02";
 const past=row("old","Fish Fry","2026-12-01","17:00");
 const a=row("a","Art Evening",today,"19:00");
 const b=row("b","Fish Fry - December 4","2026-12-04",null);
 const c=row("c","Fish Fry - December 11","2026-12-11","16:00");
 it("leads with today's listings and never labels past dates as upcoming",()=>{
  expect(residentAgenda([b,past,a,c],today,"daily").map(e=>e.id)).toEqual(["a","b"]);
  expect(residentAgenda([b,a,past],today,"today").map(e=>e.id)).toEqual(["a"]);
  expect(residentAgenda([b],today,"today")).toEqual([]);
 });
 it("uses the same fish fry search as the calendar and preserves unknown times",()=>{
  const events=[past,a,b,c],filters=readDiscoveryFilters(new URLSearchParams({q:"fish fry"}));
  expect(residentAgenda(events,today,"fish-fry")).toEqual(events.filter(e=>matchesDiscovery(e,filters,today)));
  expect(residentAgenda(events,today,"fish-fry")[0]?.event_time).toBeNull();
 });
 it("only shows actual dining-category places, matching names and locations",()=>{
  const places=[{id:"1",name:"Main Cafe",category:"dining",address:"Main St"},{id:"2",name:"Main Repair",category:"service",address:"Main St"},{id:"3",name:"Lake Bakery",category:"bakery",address:"Lake St"}];
  expect(diningMatches(places,"main").map(p=>p.id)).toEqual(["1"]);
  expect(diningMatches(places,"").map(p=>p.id)).toEqual(["3","1"]);
  expect(diningMatches(places,"pizza")).toEqual([]);
 });
});
