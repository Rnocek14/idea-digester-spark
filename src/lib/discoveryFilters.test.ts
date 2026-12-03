import {describe,it,expect} from "vitest";
import {readDiscoveryFilters,matchesDiscovery} from "./discoveryFilters";
import type {EventRow} from "./eventUtils";
const e:EventRow={id:"a",title:"Live Music: Terry Byrne",event_date:"2026-12-04",event_time:"17:30",category:"events",original_url:"https://pier290.com/event/a",performer:"Terry Byrne",geo_tier:1,metadata:{venue:"PIER 290"}};
describe("discovery filters",()=>{
 it("finds a performer and venue together and preserves dates",()=>{const f=readDiscoveryFilters(new URLSearchParams("when=weekend&category=music&q=terry+pier"));expect(matchesDiscovery(e,f,"2026-12-02")).toBe(true);expect(matchesDiscovery({...e,event_date:"2026-12-07"},f,"2026-12-02")).toBe(false);});
 it("does not mislabel an event as family-friendly",()=>expect(matchesDiscovery(e,readDiscoveryFilters(new URLSearchParams("category=family")),"2026-12-02")).toBe(false));
 it("rejects past rows and invalid filter values",()=>{const f=readDiscoveryFilters(new URLSearchParams("when=bogus&geo=bogus"));expect(f.when).toBe("all");expect(matchesDiscovery({...e,event_date:"2026-12-01"},f,"2026-12-02")).toBe(false);});
});
