import { describe, expect, it } from "vitest";
import { briefDate, weekendBounds, planBucket, isLakeGenevaEditorialItem, isPublishableLocalEvent, incidentListingState } from "./briefEditorial";

describe("Lake Geneva editorial safeguards", () => {
  it.each([
    "MCTS winter bus schedule rolls out Sunday: What you need to know",
    "Milwaukee winter parking regulations begin Dec. 1",
    "Kenosha County kicks off holidays at tree-lighting ceremony",
    "Lake Geneva neighbors: Obituaries for December 1",
    "Top stories for Dec. 1, 2026",
  ])("keeps false-local or generic headline out: %s", (title) => {
    expect(isLakeGenevaEditorialItem(title)).toBe(false);
  });
  it("preserves actual local coverage even if another city is mentioned", () => {
    expect(isLakeGenevaEditorialItem("Lake Geneva High School travels to Kenosha")).toBe(true);
    expect(isLakeGenevaEditorialItem("Riviera docks reopen")).toBe(true);
  });
  it("requires local evidence from broad regional feeds", () => {
    expect(isLakeGenevaEditorialItem("Statewide news", "Fox6 Lake Geneva")).toBe(false);
    expect(isLakeGenevaEditorialItem("City council approves funding", "TMJ4 Local News (Regional)", "The vote affects Williams Bay.")).toBe(true);
  });
  it("rejects explicit date conflicts and canceled listings", () => {
    expect(isPublishableLocalEvent({ title: "Ladies Night - December 9, 2026", event_date: "2026-12-02" }, "default")).toBe(false);
    expect(isPublishableLocalEvent({ title: "Ladies Night - December 9, 2026", event_date: "2026-12-09" }, "default")).toBe(true);
    expect(isPublishableLocalEvent({ title: "Canceled: Holiday concert", event_date: "2026-12-09" }, "default")).toBe(false);
    expect(isPublishableLocalEvent({ title: "Christmas in New York with Frank D'Ambrosio", event_date: "2026-12-02" }, "default")).toBe(true);
  });
  it("keeps a themed event when a local venue is identified", () => {
    expect(isPublishableLocalEvent({ title: "Chicago tribute concert", event_date: "2026-12-05", metadata: { venue: "PIER 290" } }, "default")).toBe(true);
    expect(isPublishableLocalEvent({ title: "Chicago concert", event_date: "2026-12-05" }, "default")).toBe(false);
  });
  it("does not apply Lake Geneva geographic filters to other cities", () => {
    expect(isPublishableLocalEvent({ title: "Madison holiday market", event_date: "2026-12-05" }, "madison")).toBe(true);
  });
});

describe("calendar boundaries", () => {
  it("keeps the local date after UTC midnight", () => {
    expect(briefDate("default", new Date("2026-12-02T02:00:00Z"))).toBe("2026-12-01");
  });
  it("uses the current weekend on Saturday and Sunday", () => {
    expect(weekendBounds("2026-12-05")).toEqual({ friday: "2026-12-04", sunday: "2026-12-06" });
    expect(weekendBounds("2026-12-06")).toEqual({ friday: "2026-12-04", sunday: "2026-12-06" });
  });
  it("never labels a Wednesday as next week", () => {
    expect(planBucket("2026-12-02", "2026-12-01")).toBe("this_week");
    expect(planBucket("2026-12-05", "2026-12-01")).toBe("weekend");
    expect(planBucket("2026-12-08", "2026-12-01")).toBe("next_week");
    expect(planBucket("2026-12-15", "2026-12-01")).toBe("later");
    expect(planBucket("2026-11-30", "2026-12-01")).toBeNull();
  });
});

describe("incident listing status", () => {
  it("does not present loading or failure as no incidents", () => {
    expect(incidentListingState(undefined, false, 0, 1000)).toBe("checking");
    expect(incidentListingState([], true, 1000, 1100)).toBe("unavailable");
    expect(incidentListingState([], false, 1000, 122000)).toBe("unavailable");
    expect(incidentListingState([], false, 1000, 1100)).toBe("none");
  });
  it("distinguishes developing and monitoring reports", () => {
    expect(incidentListingState([{ status: "developing" }], false, 1000, 1100)).toBe("active");
    expect(incidentListingState([{ status: "monitoring" }], false, 1000, 1100)).toBe("monitoring");
  });
});

describe("source calendar evidence", () => {
  it("excludes a holiday event moved to a wrong date by the recurring parser", () => {
    expect(isPublishableLocalEvent({ title: "Thanksgiving Brunch Feast", event_date: "2026-12-03", content: "11/26/2026 to 11/26/2026 - Thanksgiving Feast" }, "default")).toBe(false);
  });
  it("does not classify an unrelated broadcast as a local event", () => {
    expect(isPublishableLocalEvent({ title: "Hear the Metropolitan Opera on WPR Music", event_date: "2026-12-05", metadata: { source_name: "Wisconsin Public Radio" } }, "default")).toBe(false);
  });
});
