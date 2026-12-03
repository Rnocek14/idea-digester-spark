import {describe,it,expect} from "vitest";
import {localSearchScore,rankLocalPlaces,normalizeSearch,placeSearchScore} from "./localSearchRanking";
const places=[
 {name:"Coffee Mill",category:"dining",address:"Walworth County",description:"Local coffee shop"},
 {name:"Egg Harbor Cafe",category:"dining",address:"Lake Geneva",description:"Breakfast"},
 {name:"Cafè Calamari",category:"dining",address:"Williams Bay"},
 {name:"PIER 290",category:"dining",address:"Williams Bay"},
 {name:"The Repair Shop",category:"service",description:"Repairs near a coffee shop"},
 {name:"Big Foot Beach State Park",category:"entertainment",address:"Lake Geneva"},
 {name:"Blue Heaven Ice Cream",category:"dining",address:"Lake Geneva"},
 {name:"Foley's Bar & Grill",category:"dining",address:"Lake Geneva"},
];
describe("local search relevance",()=>{
 it("ranks exact business names above incidental words, including name variants",()=>{
  expect(rankLocalPlaces("Coffee Mill",places)[0]?.name).toBe("Coffee Mill");
  expect(rankLocalPlaces("pier290",places)[0]?.name).toBe("PIER 290");
  expect(rankLocalPlaces("cafe calamari",places)[0]?.name).toBe("Cafè Calamari");
  expect(rankLocalPlaces("foleys",places)[0]?.name).toBe("Foley's Bar & Grill");
 });
 it("supports natural queries, synonyms and real location evidence",()=>{
  expect(rankLocalPlaces("where can I find coffee near me",places)[0]?.name).toBe("Coffee Mill");
  expect(rankLocalPlaces("coffee in Williams Bay",places).map(p=>p.name)).toContain("Cafè Calamari");
  expect(rankLocalPlaces("coffee shops",places)[0]?.name).toBe("Coffee Mill");
  expect(rankLocalPlaces("restaurants",places).some(p=>p.name==="PIER 290")).toBe(true);
  expect(rankLocalPlaces("restaurants",places).some(p=>p.name==="The Repair Shop")).toBe(false);
  expect(rankLocalPlaces("coffee",places).some(p=>p.name==="Blue Heaven Ice Cream")).toBe(false);
 });
 it("is tolerant of small typos, but not numeric guesses or unrelated phrases",()=>{
  expect(rankLocalPlaces("cofee mill",places)[0]?.name).toBe("Coffee Mill");
  expect(rankLocalPlaces("cofefe mil",places)[0]?.name).toBe("Coffee Mill");
  expect(rankLocalPlaces("cofefe mlil",places)).toEqual([]);
  expect(rankLocalPlaces("pier 291",places)).toEqual([]);
  expect(rankLocalPlaces("unicorn pizza",places)).toEqual([]);
  expect(rankLocalPlaces("!!!",places)).toEqual([]);
  expect(localSearchScore("art",{title:"Cart repair"})).toBe(-1);
  expect(placeSearchScore("fish fry",{name:"Fishfry supper"})).toBeGreaterThan(0);
  expect(normalizeSearch("D’Lite")).toBe("dlite");
 });
});
