export type LocalDestination = {
  key: string;
  label: string;
  description: string;
  to: string;
  keywords: string;
  pilotOnly?: boolean;
};

const destinations: LocalDestination[] = [
  { key: "today", label: "Today", description: "News, weather and local conditions", to: "/today", keywords: "news updates current weather lake report morning briefing latest closures" },
  { key: "events", label: "Things to do", description: "What’s on around town", to: "/events", keywords: "festival concert calendar family kids activities entertainment tonight tomorrow weekend" },
  { key: "food", label: "Food & drink", description: "Find a local favorite", to: "/eats", keywords: "restaurant restaurants coffee breakfast brunch lunch dinner bar drinks cafe dining food" },
  { key: "places", label: "Local shops & services", description: "Find a place or local expert", to: "/directory", keywords: "directory shop shopping store contractor plumber electrician salon landscaping services local business" },
  { key: "community", label: "Our community", description: "Neighbors, stories and good news", to: "/community/local-love", keywords: "people stories announcements neighbors schools volunteer community local love shoutout fundraiser" },
  { key: "jobs", label: "Local jobs", description: "Work and opportunities near you", to: "/jobs", keywords: "hiring jobs employment work career vacancy" },
  { key: "alerts", label: "Local alerts", description: "Roads, incidents and public updates", to: "/incidents", keywords: "traffic road closure police fire safety emergency incident" },
  { key: "music", label: "Live music", description: "Find upcoming performances", to: "/events?category=music", keywords: "band concert music nightlife entertainment performers" },
  { key: "weekend", label: "This weekend", description: "Make a plan for Friday through Sunday", to: "/events?when=weekend", keywords: "weekend friday saturday sunday events family fun" },
  { key: "guides", label: "Explore the area", description: "Useful guides and local discoveries", to: "/guides", keywords: "history outdoors parks hike walking visitor tourism things to do attractions", pilotOnly: true },
  { key: "fish", label: "Fish fry", description: "Find the Friday fish fry guide", to: "/eats/fish-fry", keywords: "fish fry friday dinner food restaurant", pilotOnly: true },
  { key: "shore", label: "Walk the Shore Path", description: "Parking, routes and narrated stops", to: "/guides/lake-geneva-shore-path", keywords: "shore path trail walk hiking lake path parking", pilotOnly: true },
  { key: "voices", label: "Community voices", description: "Stories from around town", to: "/community/voices", keywords: "history stories essays memories voices" },
  { key: "deals", label: "Local offers", description: "Deals and specials", to: "/deals", keywords: "deal deals coupons discount sale specials savings" },
  { key: "share", label: "Share something local", description: "Submit an event, shout-out or story tip", to: "/submit", keywords: "submit share announcement event tip business update contribute" },
  { key: "homes", label: "Local real estate", description: "Housing market and neighborhood information", to: "/market-report", keywords: "homes housing real estate market house sale property", pilotOnly: true },
];

export function localDestinations(cityId: string) {
  return destinations.filter(item => !item.pilotOnly || cityId === "default");
}

function normalize(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function matchesLocalQuery(query: string, values: readonly (string | null | undefined)[]) {
  const terms = normalize(query).split(" ").filter(Boolean);
  const haystack = normalize(values.filter(Boolean).join(" "));
  return terms.every(term => haystack.includes(term));
}

export function findDestinations(cityId: string, query: string) {
  if (!normalize(query)) return [];
  return localDestinations(cityId).filter(item => matchesLocalQuery(query, [item.label, item.description, item.keywords]));
}

/** Short, recognizable examples of real searches, not another navigation menu. */
export function localSearchExamples(cityId: string) {
  return cityId === "default"
    ? ["Fish fry", "Live music", "Weekend", "Coffee"]
    : ["Coffee", "Live music", "Weekend", "Local jobs"];
}

/** Interpret a few clear calendar intents; preserve free-text searches otherwise. */
export function localEventSearchParams(query: string) {
  const intent = normalize(query);
  if (intent === "weekend" || intent === "this weekend") return new URLSearchParams({when:"weekend"});
  if (intent === "live music") return new URLSearchParams({category:"music"});
  return new URLSearchParams(query.trim() ? {q:query.trim().slice(0,100)} : {});
}
export function localEventSearchPath(query:string) {
  const params = localEventSearchParams(query);
  if (params.has("q")) return localSearchPath("/events", query);
  return params.size ? "/events?" + params.toString() : "/events";
}

export function localSearchPath(path: "/directory" | "/events", query: string) {
  const q = query.trim().slice(0, 100);
  return q ? path + "?q=" + encodeURIComponent(q) : path;
}

/** The town's edition date, not the visitor's device timezone. */
export function townDateLabel(timezone: string | undefined, now = new Date()) {
  const options: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric", timeZone: timezone || "UTC" };
  try { return new Intl.DateTimeFormat("en-US", options).format(now); }
  catch { return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(now); }
}
