import { describe, it, expect } from "vitest";
import { campaignUrl, attributedSource, validCampaign, campaignCounts, growthDrafts, completedTasks } from "./briefCampaigns";
describe("Brief growth campaigns", () => {
  it("keeps attribution and fragment on a whitelisted public destination", () => {
    expect(campaignUrl("/#subscribe", "library-partner")).toBe("https://lakegenevabrief.com/?campaign=library-partner#subscribe");
    expect(() => campaignUrl("https://outside.example", "library-partner")).toThrow();
    expect(() => campaignUrl("/#subscribe", "reader@example.com")).toThrow();
  });
  it("keeps campaign attribution separate from referral rewards", () => {
    expect(attributedSource("guide", "library-partner")).toBe("campaign:library-partner");
    expect(attributedSource("guide", "<script>")).toBe("guide");
    expect(validCampaign("a".repeat(49))).toBeNull();
  });
  it("creates reviewable guide-based drafts without an answer spoiler", () => {
    const drafts = growthDrafts("2026-12-01");
    expect(drafts[0].copy).toContain("Williams Bay to Fontana");
    expect(drafts[0].copy).not.toContain("The map lists this leg");
    expect(drafts.every(d => d.copy.includes("https://lakegenevabrief.com/"))).toBe(true);
  });
  it("counts actual source rows and rejects invalid checklist data", () => {
    expect(campaignCounts([{source:"guide"},{source:"guide"},{source:null}])).toEqual([{source:"guide",count:2},{source:"unattributed",count:1}]);
    expect(completedTasks('["review","review","unknown",1]')).toEqual(["review"]);
    expect(completedTasks("bad")).toEqual([]);
  });
});
