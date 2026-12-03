import { knownEventStart, type EventRow } from "./eventUtils";
import { hasCafeCounter } from "./placeCategories";
import { matchesDiscovery, readDiscoveryFilters } from "./discoveryFilters";
import { rankLocalPlaces } from "./localSearchRanking";

export type AgendaMode = "daily" | "today" | "fish-fry" | "weekend" | "week";

/** Every surface uses the same validated discovery index and filter semantics.
 * "Today" is a calendar date, not a claim that an event is still underway. */
export function residentAgenda(events: readonly EventRow[], today: string, mode: AgendaMode) {
  const params = new URLSearchParams();
  if (mode === "today" || mode === "weekend" || mode === "week") params.set("when",mode);
  if (mode === "fish-fry") params.set("q","fish fry");
  const filters = readDiscoveryFilters(params);
  return events.filter(e => matchesDiscovery(e, filters, today))
    .sort((a,b) => (a.event_date || "").localeCompare(b.event_date || "") || (knownEventStart(a.event_time) || "99").localeCompare(knownEventStart(b.event_time) || "99") || a.id.localeCompare(b.id))
    .slice(0, mode === "daily" ? 2 : mode === "today" ? 5 : 4);
}

type Place = { id: string; name: string; category: string | null; description?: string | null; address?: string | null; categories?:readonly string[]|null };
export function isDiningPlace(place: Place) {
  const category=(place.category||"").trim().toLowerCase();
  return /^(dining|restaurant|restaurants|food|food & drink|cafe|coffee|bar|bakery)$/.test(category) || (category==="retail"&&hasCafeCounter(place.categories));
}
export function diningMatches<T extends Place>(places: readonly T[], query: string): T[] {
  return rankLocalPlaces(query,places.filter(isDiningPlace));
}
