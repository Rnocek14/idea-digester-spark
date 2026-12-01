/** Only parse dates supported by the source. A weekday in an event description
 * is not evidence that a dated event repeats on the next such weekday. */
const MONTHS = ["january","february","march","april","may","june","july","august","september","october","november","december"];
export function isoEventDate(year: number, month: number, day: number): string | null {
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCMonth() === month - 1 && d.getUTCDate() === day ? d.toISOString().slice(0,10) : null;
}
export function explicitEventDate(text: string): string | null {
  const iso = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (iso) return isoEventDate(+iso[1]!, +iso[2]!, +iso[3]!);
  const slash = text.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d{2})\b/);
  if (slash) return isoEventDate(+slash[3]!, +slash[1]!, +slash[2]!);
  const named = text.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d{2})\b/i);
  return named ? isoEventDate(+named[3]!, MONTHS.indexOf(named[1]!.toLowerCase()) + 1, +named[2]!) : null;
}
export function sourceEventDate(title: string, content = ""): string | null {
  // Organizer title is strongest; destination calendar feeds place a date
  // or date range at the beginning of the original description.
  const fromTitle = explicitEventDate(title);
  if (fromTitle) return fromTitle;
  const prefix = content.trim().match(/^(\d{1,2}\/\d{1,2}\/20\d{2})(?:\s+to\s+\d{1,2}\/\d{1,2}\/20\d{2})?\s*(?:[-–—]|$)/i);
  if (prefix) return explicitEventDate(prefix[1]!);
  return null;
}
export function nextRecurringEventDate(title: string, content: string, today: string): string | null {
  const text = title + " " + content;
  const pattern = /\b(?:every\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)|(sundays|mondays|tuesdays|wednesdays|thursdays|fridays|saturdays))\b/i;
  const match = pattern.exec(text);
  if (!match) return null;
  const day = (match[1] || match[2]!.slice(0,-1)).toLowerCase();
  const days = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
  const date = new Date(today + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + (days.indexOf(day) - date.getUTCDay() + 7) % 7);
  return date.toISOString().slice(0,10);
}
