import { describe, expect, it } from "vitest";
import { findDestinations, localDestinations, localSearchPath, matchesLocalQuery, townDateLabel, localSearchExamples, localEventSearchParams, localEventSearchPath } from "./localDiscovery";

describe("local discovery", () => {
  it("matches useful intent phrases and ignores case", () => {
    expect(findDestinations("default", "LIVE MUSIC").some(x => x.key === "music")).toBe(true);
    expect(findDestinations("default", "fish fry").some(x => x.key === "fish")).toBe(true);
    expect(findDestinations("default", "landscaping").some(x => x.key === "places")).toBe(true);
    expect(findDestinations("default", "zzunknown")).toEqual([]);
    expect(findDestinations("default", "  ")).toEqual([]);
  });
  it("normalizes accents and requires every search term", () => {
    expect(matchesLocalQuery("cafe main", ["Café", "123 Main Street"])).toBe(true);
    expect(matchesLocalQuery("cafe oak", ["Café", "123 Main Street"])).toBe(false);
    expect(matchesLocalQuery("", [null])).toBe(true);
  });
  it("does not advertise Lake Geneva-specific guides in other cities", () => {
    expect(localDestinations("new-city").some(x => x.key === "shore")).toBe(false);
    expect(localDestinations("new-city").some(x => x.key === "places")).toBe(true);
  });
  it("uses the town timezone rather than the reader timezone", () => {
    const now = new Date("2026-12-03T02:00:00Z");
    expect(townDateLabel("America/Chicago", now)).toBe("Wednesday, December 2");
    expect(townDateLabel("Europe/London", now)).toBe("Thursday, December 3");
    expect(townDateLabel("invalid-zone", now)).toBe("Thursday, December 3");
  });
  it("offers useful local search examples without advertising another town's specialty", () => {
    for(const city of ["default","other"]) {
      const examples=localSearchExamples(city);
      expect(examples.length).toBe(4);
      expect(examples.every(q=>findDestinations(city,q).length>0)).toBe(true);
    }
    expect(localSearchExamples("default")).toContain("Fish fry");
    expect(localSearchExamples("other")).not.toContain("Fish fry");
  });
  it("routes example searches to the same actual event filters as the calendar", () => {
    expect(localEventSearchParams("This weekend").get("when")).toBe("weekend");
    expect(localEventSearchPath("Weekend")).toBe("/events?when=weekend");
    expect(localEventSearchPath("Live music")).toBe("/events?category=music");
    expect(localEventSearchPath("Fish fry")).toBe("/events?q=Fish%20fry");
    expect(localEventSearchPath("A & B?")).toBe("/events?q=A%20%26%20B%3F");
    expect(localEventSearchPath("live music this weekend")).toBe("/events?when=weekend&category=music");
    expect(localEventSearchPath("concerts at PIER290 tomorrow")).toBe("/events?when=tomorrow&category=music&q=pier+290");
    expect(localEventSearchPath("what’s happening today")).toBe("/events?when=today");
    expect(localEventSearchPath("what’s going on tomorrow")).toBe("/events?when=tomorrow");
    expect(localEventSearchPath("things to do this weekend")).toBe("/events?when=weekend");
    expect(localEventSearchPath("music this weekend")).toBe("/events?when=weekend&category=music");
    expect(localEventSearchPath("fish fry this weekend")).toBe("/events?when=weekend&q=fish+fry");
    expect(localEventSearchPath("Belfry Music Theatre")).toBe("/events?q=Belfry%20Music%20Theatre");
    expect(findDestinations("default","lost dog")[0]?.key).toBe("board");
    expect(findDestinations("default","live music this weekend")[0]?.to).toBe("/events?when=weekend&category=music");
  });
  it("encodes search text as a single query parameter", () => {
    expect(localSearchPath("/directory", "A & B?")).toBe("/directory?q=A%20%26%20B%3F");
    expect(localSearchPath("/events", "  ")).toBe("/events");
  });
});
