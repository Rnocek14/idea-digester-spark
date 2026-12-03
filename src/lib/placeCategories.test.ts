import {describe,it,expect} from "vitest";
import {placeTypeLabels,placeTypeKeywords} from "./placeCategories";
import {rankLocalPlaces} from "./localSearchRanking";
import {diningMatches,residentAgenda} from "./residentFlow";
import type {EventRow} from "./eventUtils";
// Names and classifications sampled from the existing pilot directory,
// deliberately excluding contact data and generated descriptions.
const places=[
 {id:"oak",name:"Oakfire",category:"dining",categories:["pizza_restaurant","restaurant","food","point_of_interest"]},
 {id:"boxed",name:"Boxed and Burlap",category:"dining",categories:["coffee_shop","cafe","event_venue","store"]},
 {id:"pier",name:"PIER 290",category:"dining",categories:["american_restaurant","brunch_restaurant","seafood_restaurant"]},
 {id:"grocer",name:"Green Grocer & Deli",category:"retail",categories:["grocery_store","deli","coffee_shop","cafe"]},
 {id:"hardware",name:"The Home Depot",category:"retail",categories:["home_improvement_store","hardware_store","store"]},
 {id:"golf",name:"Abbey Springs",category:"entertainment",categories:["golf_course","point_of_interest"]},
 {id:"gas",name:"Shell",category:"service",categories:["gas_station","convenience_store","restaurant","food"]},
 {id:"repair",name:"Unrelated shop",category:"service",categories:["store","establishment","point_of_interest","food","toString"]},
];
describe("directory listing types",()=>{
 it("finds real classifications even when business names and descriptions omit the terms",()=>{
  expect(rankLocalPlaces("pizza",places).map(p=>p.id)).toEqual(["oak"]);
  expect(rankLocalPlaces("seafood",places).map(p=>p.id)).toEqual(["pier"]);
  expect(rankLocalPlaces("coffee",places).map(p=>p.id).sort()).toEqual(["boxed","grocer"]);
  expect(rankLocalPlaces("golf",places).map(p=>p.id)).toEqual(["golf"]);
  expect(rankLocalPlaces("hardware",places).map(p=>p.id)).toEqual(["hardware"]);
 });
 it("does not treat broad provider tags as factual services or menus",()=>{
  expect(placeTypeLabels(["food","store","restaurant","toString"])).toEqual([]);
  expect(placeTypeKeywords(null)).toEqual([]);
  expect(rankLocalPlaces("plumber",places)).toEqual([]);
  expect(rankLocalPlaces("vegan pizza",places)).toEqual([]);
  expect(rankLocalPlaces("restaurant",places).map(p=>p.id)).not.toContain("gas");
 });
 it("allows explicitly listed café counters without turning every shop into a restaurant",()=>{
  expect(diningMatches(places,"coffee").map(p=>p.id).sort()).toEqual(["boxed","grocer"]);
  expect(diningMatches(places,"").map(p=>p.id)).not.toContain("gas");
  expect(diningMatches(places,"").map(p=>p.id)).not.toContain("hardware");
 });
 it("orders known 12-hour and 24-hour event times correctly, placing unknown times last",()=>{
  const row=(id:string,time:string|null):EventRow=>({id,title:"Local event "+id,event_date:"2026-12-02",event_time:time,category:"events",original_url:null});
  expect(residentAgenda([row("evening","5:30 PM"),row("noon","12:00PM"),row("unknown",null),row("morning","09:00:00")],"2026-12-02","today").map(e=>e.id)).toEqual(["morning","noon","evening","unknown"]);
 });
});
