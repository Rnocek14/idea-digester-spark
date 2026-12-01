import { describe, it, expect } from "vitest";
import { eventTitleKey, dedupeEvents, startTimeKey } from "./eventDedupe";

describe("eventTitleKey", () => {
  it("treats the two Pier 290 Mike VanDyke listings as the same event", () => {
    expect(eventTitleKey("Mike VanDyke @ PIER 290")).toBe(
      eventTitleKey("Live Music: Mike VanDyke – November 19, 2026"),
    );
  });
  it("keeps different acts apart", () => {
    expect(eventTitleKey("Mike VanDyke @ PIER 290")).not.toBe(eventTitleKey("Svett Sauna Experience"));
  });
});

describe("calendar duplicate policy", () => {
  const row = (id: string, title: string, date = "2026-12-04", time: string | null = "7:00 PM", venue = "PIER 290") => ({ id, title, event_date: date, event_time: time, metadata: { venue } });
  it("merges observed spelling variants and venue-feed copies", () => {
    const events = [row("1","D'Lite Duo @ PIER 290"), row("2","D’Lite Duo @ PIER 290"), row("3","DLite Duo @ PIER 290","2026-12-04",null), { ...row("4","Live Music: D’Lite Duo – December 4, 2026","2026-12-04",null), metadata: undefined, original_url: "https://pier290.com/event/live-music-dlite-duo-december-4-2026/", source: {name:"PIER 290 - Events"} }];
    expect(dedupeEvents(events).map(e=>e.id)).toEqual(["1"]);
  });
  it("keeps different dates, venues, sessions and acts", () => {
    const events = [row("1","Jazz concert"), row("2","Jazz concert","2026-12-05"), row("3","Jazz concert","2026-12-04","7:00 PM","Baker House"),row("4","Jazz concert","2026-12-04","9:00 PM"),row("5","Fish Fry")];
    expect(dedupeEvents(events)).toHaveLength(5);
  });
  it("does not guess an event's venue from a broad source", () => {
    const events = [row("1","Concert"),row("2","Concert")].map(e=>({...e,metadata:undefined}));
    expect(dedupeEvents(events)).toHaveLength(2);
  });
  it("normalizes equivalent start times", () => {
    expect(startTimeKey("7:00PM - 10:00PM")).toBe("19:00");
    expect(startTimeKey("19:00")).toBe("19:00");
    expect(startTimeKey(null)).toBe("");
  });
});
