export const TOWN_SECTIONS = [
  { key: "live", title: "Live", subtitle: "Right now" },
  { key: "latest", title: "Latest", subtitle: "Around town" },
  { key: "later", title: "Later", subtitle: "Make a plan" },
  { key: "explore", title: "Explore", subtitle: "Discover local" },
] as const;
export type TownSection = typeof TOWN_SECTIONS[number]["key"];

export function resolveTownSection(section: string | null | undefined, hash = ""): TownSection {
  if (TOWN_SECTIONS.some(item => item.key === section)) return section as TownSection;
  const anchor = hash.replace(/^#/, "");
  if (["know-the-lake", "community", "town-explore", "local-favorites", "local-passport", "town-photos", "neighborhood-board"].includes(anchor)) return "explore";
  if (anchor === "town-live") return "live";
  if (anchor === "town-later" || anchor === "later-mobile") return "later";
  return "latest";
}

export function calendarIndex(date: string) {
  const n = Date.parse(date + "T00:00:00Z");
  return Number.isFinite(n) ? Math.floor(n / 86400000) : 0;
}

/** Stable across devices, refreshes, and timezones; no random reshuffling. */
export function dailyPick<T>(items: readonly T[], date: string, offset = 0): T | undefined {
  if (!items.length) return undefined;
  const index = calendarIndex(date) + offset;
  return items[((index % items.length) + items.length) % items.length];
}

type LocalGuide = { title: string; description: string; path: string; area: string };
const lakeGuides: readonly LocalGuide[] = [
  { title: "Walk a little of the Shore Path", description: "Find a stretch of shoreline, a place to park and a story along the way.", path: "/guides/lake-geneva-shore-path", area: "Geneva Lake" },
  { title: "Discover Yerkes Observatory", description: "Explore the history of this familiar landmark and plan a visit.", path: "/guides/yerkes-observatory", area: "Williams Bay" },
  { title: "Find a favorite lakeside spot", description: "Explore public beaches, access points and places to spend time by the water.", path: "/guides/lake-geneva-public-access-guide", area: "Geneva Lake" },
  { title: "Spend some time at Big Foot Beach", description: "Discover the state park's walking trails, beach and visitor information.", path: "/guides/big-foot-beach-state-park", area: "Lake Geneva" },
  { title: "The story of the Streblow boat", description: "Get to know a piece of our local boating heritage.", path: "/guides/streblow-boats-geneva-lake", area: "Geneva Lake" },
  { title: "Get to know Williams Bay", description: "Explore the character of another community around the lake.", path: "/guides/lake-geneva-vs-williams-bay", area: "Williams Bay" },
  { title: "Get to know Fontana", description: "A guide to life at the west end of the lake.", path: "/guides/fontana-vs-lake-geneva", area: "Fontana" },
];

export function dailyLocalGuide(cityId: string, date: string) {
  return cityId === "default" ? dailyPick(lakeGuides, date) : undefined;
}

export function weeklyTradition(cityId: string, date: string) {
  const day = new Date(date + "T12:00:00Z").getUTCDay();
  const days = [
    { title: "A Sunday around town", description: "Look back, discover a local story and plan the week ahead.", path: "/events?when=week" },
    { title: "A fresh week in town", description: "See what's coming up over the next seven days.", path: "/events?when=week" },
    { title: "Meet Main Street", description: "Find a shop or service you might not have discovered yet.", path: "/directory" },
    { title: "Shop close to home", description: "Explore local businesses and listed offers.", path: "/deals" },
    { title: "Your weekend starts here", description: "Find something to look forward to Friday through Sunday.", path: "/events?when=weekend" },
    cityId === "default"
      ? { title: "Friday fish fry", description: "A local tradition. Check the guide and confirm current hours.", path: "/eats/fish-fry" }
      : { title: "Friday around town", description: "Discover local dining and entertainment.", path: "/eats" },
    { title: "Make a little time for town", description: "See today's listed gatherings and activities.", path: "/events?when=today" },
  ];
  return days[day] ?? days[1]!;
}

export function featuredLocalPlace<T extends { id: string; name: string; category?: string | null; address?: string | null }>(places: readonly T[], date: string) {
  const eligible = places.filter(p => p.name.trim() && p.address?.trim() && ["dining","retail","entertainment","service","marina"].includes(p.category || ""));
  const ordered = [...eligible].sort((a,b) => a.id.localeCompare(b.id));
  return dailyPick(ordered,date);
}
