import type { EventRow } from "./eventUtils";
import { matchesDiscovery, readDiscoveryFilters } from "./discoveryFilters";
import { matchesLocalQuery } from "./localDiscovery";

export type AgendaMode = "daily" | "today" | "fish-fry" | "weekend" | "week";

/** Every surface uses the same validated discovery index and filter semantics.
 * "Today" is a calendar date, not a claim that an event is still underway. */
export function residentAgenda(events: readonly EventRow[], today: string, mode: AgendaMode) {
  const params = new URLSearchParams();
  if (mode === "today" || mode === "weekend" || mode === "week") params.set("when",mode);
  if (mode === "fish-fry") params.set("q","fish fry");
  const filters = readDiscoveryFilters(params);
  return events.filter(e => matchesDiscovery(e, filters, today))
    .sort((a,b) => (a.event_date || "").localeCompare(b.event_date || "") || (a.event_time || "99").localeCompare(b.event_time || "99") || a.id.localeCompare(b.id))
    .slice(0, mode === "daily" ? 2 : mode === "today" ? 5 : 4);
}

type Place = { id: string; name: string; category: string | null; description?: string | null; address?: string | null };
export function isDiningPlace(place: Place) {
  return /^(dining|restaurant|restaurants|food|food & drink|cafe|coffee|bar|bakery)$/i.test((place.category || "").trim());
}
export function diningMatches<T extends Place>(places: readonly T[], query: string): T[] {
  return places.filter(p => isDiningPlace(p) && matchesLocalQuery(query, [p.name,p.address,p.description,p.category]))
    .sort((a,b) => a.name.localeCompare(b.name));
}
