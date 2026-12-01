import { useQuery } from "@tanstack/react-query";
import { useCityConfig } from "@/hooks/useCityConfig";
import { briefDate, isLakeGenevaEditorialItem } from "@/lib/briefEditorial";
import { Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { Star } from "lucide-react";

const GINA_ID = "db06b0ce-2fe3-4a01-a870-7f2aef1913a6";

type GinaInfo = {
  name: string;
  logo_url: string | null;
  zillow_rating: number | null;
  zillow_review_count: number | null;
};

function GinaSponsorLine({ gina }: { gina: GinaInfo | null }) {
  return (
    <Link
      to="/selling-lake-geneva"
      className="mt-3 flex items-center gap-3 group rounded-md hover:bg-slate-50 -mx-2 px-2 py-2 transition-colors"
    >
      <div className="w-9 h-9 rounded-full overflow-hidden bg-slate-100 border-2 border-white shadow-xs flex-shrink-0">
        {gina?.logo_url ? (
          <img
            src={gina.logo_url}
            alt={gina.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
          Brought to you by
        </p>
        <p className="text-[12.5px] text-slate-800 leading-tight">
          <span className="font-semibold group-hover:text-blue-700 transition-colors">
            {gina?.name || "Gina Nocek"}
          </span>
          <span className="text-slate-500"> — Lake Geneva Realtor</span>
        </p>
        {gina?.zillow_rating && gina?.zillow_review_count ? (
          <div className="flex items-center gap-1 mt-0.5">
            <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
            <span className="text-[10px] text-slate-500">
              {gina.zillow_rating.toFixed(1)} · {gina.zillow_review_count} reviews
            </span>
          </div>
        ) : null}
      </div>
      <span className="text-[11px] text-slate-400 group-hover:text-blue-700 transition-colors">
        →
      </span>
    </Link>
  );
}

type BriefStory = {
  id: string;
  title: string;
  category: string | null;
  original_url: string | null;
  publish_date?: string | null;
  created_at?: string | null;
};

const categoryLead = (category: string | null): string => {
  const c = (category || "").toLowerCase();
  if (c === "civic") return "At City Hall";
  if (c === "news") return "Around town";
  if (c === "events") return "On the calendar";
  if (c === "community") return "From the community";
  if (c === "dining") return "On the menu";
  if (c === "schools") return "In our schools";
  if (c === "real_estate") return "On the market";
  return "Worth knowing";
};

// The brief is the first thing a reader sees, so it should never lead with
// obituary roundups or out-of-area headlines. Kept title-only, matching the
// ingestion-side locality rule.
const OBIT_RE = /\bobituar|\bdeath notice|\bin memoriam\b|\bfuneral\b/i;
function isBriefWorthy(s: BriefStory, cityId: string): boolean {
  const t = s.title || "";
  return !!t.trim() && !OBIT_RE.test(t) && s.category !== "events" &&
    (cityId !== "default" || isLakeGenevaEditorialItem(t));
}

/** A saved daily edition is useful even when the news feed is unavailable. */
export default function TodaysBriefBlock({ stories, storiesLoading = false, storiesFailed = false }: {
  stories: BriefStory[]; storiesLoading?: boolean; storiesFailed?: boolean;
}) {
  const { id: cityId, site_name: siteName } = useCityConfig();
  const date = briefDate(cityId);
  const brief = useQuery({
    queryKey: ["today-editorial-brief", cityId, date],
    queryFn: async () => {
      const { data, error } = await supabase.from("daily_briefs")
        .select("body, model").eq("city_id", cityId)
        .eq("brief_date", date).eq("status", "published").maybeSingle();
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  const { data: gina = null } = useQuery({
    queryKey: ["brief-presenting-sponsor", cityId],
    enabled: cityId === "default",
    queryFn: async () => {
      const { data, error } = await supabase.from("business_profiles")
        .select("name, logo_url, zillow_rating, zillow_review_count")
        .eq("id", GINA_ID).maybeSingle();
      if (error) throw error;
      return data as GinaInfo | null;
    },
    staleTime: 30 * 60 * 1000,
  });
  const today = new Date(date + "T12:00:00Z").toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", timeZone: "UTC",
  });
  const briefBody = brief.data?.body?.trim() || "";
  const automated = brief.data?.model === "source_headlines";
  // Render the AI brief if we have it
  if (briefBody && !brief.isError) {
    return (
      <aside
        aria-label="Today's Brief"
        className="mb-8 rounded-md border border-slate-200 bg-gradient-to-br from-stone-50 via-white to-sky-50/40 px-5 py-5 sm:px-6 sm:py-6"
      >
        <div className="flex items-baseline justify-between mb-3 pb-2 border-b border-slate-200/80">
          <h2
            className="text-base sm:text-lg text-slate-900"
            style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 700 }}
          >
            Today's Brief
          </h2>
          <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-slate-500">
            {today}
          </span>
        </div>

        <p
          className="text-[15px] sm:text-[15.5px] text-slate-800 leading-[1.65] whitespace-pre-line"
          style={{ fontFamily: "Georgia, 'Playfair Display', serif" }}
        >
          {briefBody}
        </p>

        <div className="mt-4 pt-3 border-t border-slate-200/80 flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-200/70 text-[11px] font-bold text-amber-900">
            G
          </span>
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            {automated ? "Source-headline edition · The Brief desk" : `Editorial digest · ${siteName}`}
          </span>
        </div>

        {cityId === "default" && <GinaSponsorLine gina={gina} />}
      </aside>
    );
  }

  // Fallback: title-assembly brief (used until 5am or on generation failure)
  const items = storiesFailed ? [] : stories.filter(s => isBriefWorthy(s, cityId)).slice(0, 3);
  const loading = brief.isPending || storiesLoading;
  const unavailable = brief.isError || storiesFailed;
  const intro = items.length
    ? "A quick look at recent local headlines."
    : loading ? "Checking the latest edition and local headlines…"
    : unavailable ? "The latest edition or news feed is temporarily unavailable."
    : "No new headlines in the brief yet. There is still plenty to explore.";

  return (
    <aside
      aria-label="Today's Brief"
      className="mb-8 rounded-md border border-slate-200 bg-gradient-to-br from-stone-50 via-white to-sky-50/40 px-5 py-5 sm:px-6 sm:py-6"
    >
      <div className="flex items-baseline justify-between mb-3 pb-2 border-b border-slate-200/80">
        <h2
          className="text-base sm:text-lg text-slate-900"
          style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 700 }}
        >
          Today's Brief
        </h2>
        <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-slate-500">
          {today}
        </span>
      </div>

      <p className="text-[13px] text-slate-600 mb-3 italic">
        {intro}
      </p>

      {items.length === 0 && !loading && (
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
          <Link to="/events" className="font-medium text-blue-700 hover:underline">Find upcoming events</Link>
          <Link to="/guides" className="font-medium text-blue-700 hover:underline">Explore local guides</Link>
          {brief.isError && <button type="button" onClick={() => void brief.refetch()} className="font-medium text-blue-700 hover:underline">Retry edition</button>}
        </div>
      )}
      <ol className="space-y-2.5">
        {items.map((story, idx) => {
          const lead = categoryLead(story.category);
          const content = (
            <span className="text-[14.5px] text-slate-800 leading-snug">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 mr-2">
                {lead}
              </span>
              <span style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 600 }}>
                {story.title}
              </span>
            </span>
          );
          return (
            <li key={story.id} className="flex items-start gap-2.5">
              <span className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                {idx + 1}.
              </span>
              {story.original_url ? (
                <a
                  href={story.original_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 hover:text-blue-700 transition-colors"
                >
                  {content}
                </a>
              ) : (
                <button
                  onClick={() => {
                    const el = document.getElementById(`story-${story.id}`);
                    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className="flex-1 text-left hover:text-blue-700 transition-colors"
                >
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ol>

      <p className="mt-4 pt-3 border-t border-slate-200/80 text-[11px] font-mono uppercase tracking-wider text-slate-500">
        — The Brief desk
      </p>
      {cityId === "default" && <GinaSponsorLine gina={gina} />}
    </aside>
  );
}