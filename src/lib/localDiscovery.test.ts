import { describe, expect, it } from "vitest";
import { findDestinations, localDestinations, localSearchPath, matchesLocalQuery, townDateLabel } from "./localDiscovery";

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
  it("encodes search text as a single query parameter", () => {
    expect(localSearchPath("/directory", "A & B?")).toBe("/directory?q=A%20%26%20B%3F");
    expect(localSearchPath("/events", "  ")).toBe("/events");
  });
});
