import { describe, it, expect } from "vitest";
import { resolveTownSection, dailyPick, dailyLocalGuide, featuredLocalPlace, weeklyTradition } from "./townExperience";
describe("town experience", () => {
  it("keeps Latest as the default and supports explicit tabs and shared anchors", () => {
    expect(resolveTownSection(null)).toBe("latest");
    expect(resolveTownSection("invalid")).toBe("latest");
    expect(resolveTownSection("live")).toBe("live");
    expect(resolveTownSection("later")).toBe("later");
    expect(resolveTownSection(null,"#know-the-lake")).toBe("explore");
    expect(resolveTownSection("latest","#know-the-lake")).toBe("latest");
  });
  it("rotates consistently by date, not by page load", () => {
    const items = ["a","b","c"];
    expect(dailyPick(items,"2026-12-02")).toBe(dailyPick(items,"2026-12-02"));
    expect(dailyPick(items,"2026-12-02")).not.toBe(dailyPick(items,"2026-12-03"));
    expect(dailyPick([],"2026-12-02")).toBeUndefined();
  });
  it("uses only existing Lake Geneva guides and does not leak them into other editions", () => {
    expect(dailyLocalGuide("default","2026-12-02")?.path).toMatch(/^\/guides\//);
    expect(dailyLocalGuide("another-town","2026-12-02")).toBeUndefined();
    expect(weeklyTradition("default","2026-12-04").path).toBe("/eats/fish-fry");
    expect(weeklyTradition("another-town","2026-12-04").path).toBe("/eats");
  });
  it("rotates actual eligible public listings without preferring sponsors", () => {
    const a = {id:"1",name:"Local Cafe",category:"dining",address:"Main Street"};
    const b = {id:"2",name:"Local Store",category:"retail",address:"Lake Street"};
    const missing = {id:"3",name:"Incomplete",category:"retail",address:null};
    const realEstate = {id:"4",name:"Real Estate",category:"real-estate",address:"Main Street"};
    const chosen = featuredLocalPlace([a,b,missing,realEstate],"2026-12-02");
    expect([a,b]).toContain(chosen);
    expect(featuredLocalPlace([b,a,missing,realEstate],"2026-12-02")).toEqual(chosen);
    expect(featuredLocalPlace([missing,realEstate],"2026-12-02")).toBeUndefined();
  });
});
