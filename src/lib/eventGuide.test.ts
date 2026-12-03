import {describe,it,expect} from "vitest";
import {eventGuide,canShowEvent,recurringDays,discoveryPath,sourceLink,venueCalendarPath,isMusicListing} from "./eventGuide";
import {buildIcs,formatEventTime,extractVenue,type EventRow} from "./eventUtils";
const event:EventRow={id:"e",title:"Live Music: Terry Byrne — December 3, 2026",event_date:"2026-12-03",event_time:"5:30 PM",category:"events",performer:"Terry Byrne",original_url:"https://pier290.com/event/terry",metadata:{source_name:"PIER 290 - Events",original_event_date:"2026-12-03"},summary:"Invented venue Riviera Ballroom"};
describe("Brief discovery guide",()=>{
 it("writes from recorded facts rather than generated or copied source prose",()=>{
  const g=eventGuide(event);expect(g.lead).toContain("Terry Byrne is listed to perform at PIER 290");expect(g.lead).not.toContain("Riviera");expect(g.time).toBe("5:30 PM");expect(g.dateVerified).toBe(true);
 });
 it("does not infer a venue from a colon, performer from prose, or price",()=>{
  const g=eventGuide({...event,title:"Live Music: Open Mic",performer:"your meal.",original_url:null,metadata:{},event_time:null});
  expect(g.venue).toBe("");expect(g.performer).toBe("");expect(g.price).toBe("");expect(g.time).toBe("");
  expect(extractVenue({title:"Concert: Holiday Special",metadata:null})).toBe("");
 });
 it("distinguishes recurring, canceled, conflicting and dated listings",()=>{
  expect(canShowEvent(event,"default")).toBe(true);expect(canShowEvent({...event,event_date:"2026-12-04"},"default")).toBe(false);
  expect(canShowEvent({...event,title:"Cancelled: Live Music"},"default")).toBe(false);
  expect(canShowEvent({...event,event_date:null,metadata:{recurring_days:["friday"]}},"default")).toBe(true);
  expect(canShowEvent({...event,event_date:null,metadata:{}},"default")).toBe(false);
  expect(recurringDays({recurring_days:["Friday","Friday","unknown",123]})).toEqual(["friday"]);
 });
 it("builds internal routes and rejects unsafe source URLs",()=>{
  expect(discoveryPath(event)).toBe("/events/e");expect(discoveryPath({...event,event_date:null})).toMatch(/^\/stories\//);
  expect(venueCalendarPath(event)).toBe("/events?venue=pier290");expect(sourceLink("javascript:alert(1)")).toBeNull();expect(sourceLink("https://x:y@example.test")).toBeNull();expect(isMusicListing(event)).toBe(true);
 });
 it("does not fabricate start time, duration or timezone",()=>{
  expect(formatEventTime("7:00")).toBe("");expect(formatEventTime("25:99")).toBe("");expect(formatEventTime("17:30:00")).toBe("5:30 PM");
  const known=buildIcs(event,"America/Chicago","https://lakegenevabrief.com/events/e");
  expect(known).toContain("DTSTART;TZID=America/Chicago:20261203T173000");expect(known).not.toContain("DTEND");expect(known).toContain("URL:https://lakegenevabrief.com/events/e");
  const unknown=buildIcs({...event,event_time:null},"America/Chicago");expect(unknown).toContain("DTSTART;VALUE=DATE:20261203");expect(unknown).not.toContain("190000");expect(unknown).toContain("Date reminder only");
  expect(buildIcs({...event,event_date:"2026-02-30"},"America/Chicago")).toBe("");
  expect(buildIcs({...event,title:"Test\r\nBEGIN:VEVENT"},"America/Chicago")).toContain("SUMMARY:Test\\nBEGIN:VEVENT");
 });
});
