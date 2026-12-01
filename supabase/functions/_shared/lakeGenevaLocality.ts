/**
 * Lake Geneva edition only. Source trust and AI-generated summaries are NOT
 * evidence that a particular article takes place in the coverage area.
 * This is a deliberately conservative guard, not a semantic fact checker.
 */
const CORE = /\b(?:lake geneva|geneva lake|williams bay|fontana|53147|53125|53191|riviera(?: pier| docks| ballroom)?|flat iron park|flat iron tap|big foot beach|wrigley drive|horticultural hall|grand geneva|abbey resort|pier 290|baker house|geneva tap house|topsy turvy|harpoon willie|crafted americana|chuck['’]s lakeshore|gordy['’]s|yerkes(?: observatory)?)\b/i;
const COUNTY = /\b(?:walworth(?: county)?|delavan|elkhorn|town of linn|bloomfield|darien|east troy|lake como|powers lake|badger high school|genoa city|pell lake|lyons|whitewater)\b/i;
const OUTSIDE = /\b(?:milwaukee|madison|chicago|racine|kenosha|waukesha|green bay|appleton|oshkosh|janesville|beloit|rockford|brookfield|wauwatosa|fond du lac|mcts)\b/i;
const GENERIC = /\bobituaries for\b|^\s*(?:top stories|news headlines|daily headlines)\s+for\b/i;

export type Locality = { tier: 0 | 1 | 2; label: string | null; reason: string };
export function lakeGenevaLocality(title: string, originalExcerpt = ""): Locality {
  const headline = title.replace(/<[^>]+>/g, " ").trim();
  if (!headline || GENERIC.test(headline)) {
    return { tier: 0, label: null, reason: "generic_or_roundup" };
  }
  // A genuine local subject may also reference an out-of-area city.
  if (CORE.test(headline)) return { tier: 1, label: "Lake Geneva", reason: "local_headline" };
  if (COUNTY.test(headline)) return { tier: 2, label: "Walworth County", reason: "county_headline" };
  if (OUTSIDE.test(headline)) return { tier: 0, label: null, reason: "outside_headline" };
  // Only source-provided article text (not a generated summary, source name,
  // geo_label, location_tags or source default) can support a non-specific title.
  const excerpt = originalExcerpt.replace(/<[^>]+>/g, " ").slice(0, 1200);
  if (CORE.test(excerpt)) return { tier: 1, label: "Lake Geneva", reason: "local_source_excerpt" };
  if (COUNTY.test(excerpt)) return { tier: 2, label: "Walworth County", reason: "county_source_excerpt" };
  return { tier: 0, label: null, reason: "no_local_evidence" };
}
