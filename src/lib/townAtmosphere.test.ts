import { describe, it, expect } from "vitest";
import { seasonalGuide, townGreeting, townMastheadPhoto, townPostcard, townSeason } from "./townAtmosphere";

describe("the hometown atmosphere", () => {
  it("greets readers in the town's timezone", () => {
    expect(townGreeting("America/Chicago",new Date("2026-12-03T04:25:00Z"))).toBe("Good evening");
    expect(townGreeting("America/Chicago",new Date("2026-12-03T14:00:00Z"))).toBe("Good morning");
    expect(townGreeting("America/Chicago",new Date("2026-12-03T21:00:00Z"))).toBe("Good afternoon");
    expect(townGreeting("invalid",new Date("2026-12-03T14:00:00Z"))).toBe("Good afternoon");
  });
  it("selects the season from the edition date", () => {
    expect(townSeason("2026-12-02")).toBe("winter");
    expect(townSeason("2027-03-01")).toBe("spring");
    expect(townSeason("2027-06-01")).toBe("summer");
    expect(townSeason("2027-09-01")).toBe("autumn");
    expect(townSeason("invalid")).toBeUndefined();
    expect(seasonalGuide("default","2026-12-02")?.path).toBe("/guides/things-to-do-lake-geneva-in-winter");
    expect(seasonalGuide("another-city","2026-12-02")).toBeUndefined();
  });
  it("uses credited, dated local photographs and keeps them city-specific", () => {
    const photo = townMastheadPhoto("default");
    expect(photo?.caption).toContain("2025");
    expect(photo?.credit).toBeTruthy();
    expect(photo?.source).toContain("commons.wikimedia.org");
    expect(photo?.licenseUrl).toContain("creativecommons.org");
    expect(townMastheadPhoto("another-city")).toBeUndefined();
    expect(townPostcard("another-city","2026-12-02")).toBeUndefined();
    const a = townPostcard("default","2026-12-02");
    const b = townPostcard("default","2026-12-03");
    expect(a?.id).not.toBe(b?.id);
    for (const p of [a,b]) {
      expect(p?.credit).toBeTruthy();
      expect(p?.source).toContain("commons.wikimedia.org");
      expect(p?.licenseUrl).toContain("creativecommons.org");
      expect(p?.caption).toMatch(/1900|2010/);
    }
  });
});
