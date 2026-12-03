import { discoveryPath,eventGuide } from "@/lib/eventGuide";
import LocalDiscovery from "@/components/LocalDiscovery";
import TownDiscoveries from "@/components/TownDiscoveries";
import TownSectionNav from "@/components/TownSectionNav";
import { resolveTownSection, type TownSection } from "@/lib/townExperience";
import { townDateLabel } from "@/lib/localDiscovery";
import type {EventRow} from "@/lib/eventUtils";
import { SHORE_PATH_MAP_MILES } from "@/lib/shorePathPlanning";
import { useState, useEffect, useRef } from "react";
import { getSiteOrigin } from "@/lib/cityId";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams, useLocation, Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import PageShell from "@/components/PageShell";
import { StoryCard } from "@/components/StoryCard";
import WeatherWidget from "@/components/WeatherWidget";
import LiveIncidentsSidebar, { useIncidentStatus } from "@/components/LiveIncidentsSidebar";
import HappeningTodayWidget from "@/components/HappeningTodayWidget";
import EditorialLaterRail from "@/components/EditorialLaterRail";
import RightRailTemporal from "@/components/RightRailTemporal";
import GinaNeighborCard from "@/components/GinaNeighborCard";
import LakeGenevaByNumbers from "@/components/LakeGenevaByNumbers";
import CommunityDeskBlock from "@/components/CommunityDeskBlock";
import NowHiringWidget from "@/components/NowHiringWidget";
import TodaysBriefBlock from "@/components/TodaysBriefBlock";
import WeeklyRecapBlock from "@/components/WeeklyRecapBlock";
import LakeBeatLine from "@/components/LakeBeatLine";
import HistoryTodayBlock from "@/components/HistoryTodayBlock";
import ShorePathRegisterBlock from "@/components/ShorePathRegisterBlock";
import BusinessStoryBlock from "@/components/BusinessStoryBlock";
import { InlineSubscribeCTA } from "@/components/InlineSubscribeCTA";
import { StickySubscribeBanner } from "@/components/StickySubscribeBanner";
import { PresentedBySection } from "@/components/PresentedBySection";
import { SuggestionBoxCard } from "@/components/SuggestionBox";
import { getReferralSource } from "@/lib/referralTracking";
import BriefSubscribeForm from "@/components/BriefSubscribeForm";
import { useCityConfig } from "@/hooks/useCityConfig";
import { NavLink } from "@/components/NavLink";
import { Home, Star, Phone, ChevronDown, ChevronUp } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { PageMeta } from "@/components/PageMeta";
import { LG_ALL_KEYWORDS } from "@/lib/seoKeywords";
import { useLocalFeed } from "@/hooks/useLocalFeed";
import { StoryDots } from "@/components/StoryDots";
import { useActiveStoryIndex } from "@/hooks/useActiveStoryIndex";
import { trackStoryEvent, pillarFromCategory } from "@/lib/trackStoryEvent";

/**
 * Homepage share card. Spaces are percent-encoded: several social crawlers
 * drop an og:image URL containing raw spaces and render no preview at all.
 */
const HOME_SOCIAL_IMAGE =
  "https://storage.googleapis.com/gpt-engineer-file-uploads/SvWZJGynpjYPoF316Lv9RVB7o2F2/social-images/social-1764815719524-ChatGPT%20Image%20Dec%203,%202025,%2007_21_23%20PM.png";


// Category order for topic mode filtering
const categoryOrder = ['news', 'civic', 'events', 'dining', 'community', 'schools', 'real_estate'];

// Right Now shares the same listing query as the incident card. A database
// refresh is not proof that every upstream emergency source has been checked.
const LiveColumnHeader = () => {
  const { presentation, dataUpdatedAt } = useIncidentStatus();
  const display = {
    checking: { label: "Checking reports", color: "text-slate-300", dot: "bg-slate-400" },
    unavailable: { label: "Status unavailable", color: "text-amber-300", dot: "bg-amber-400" },
    active: { label: "Reports listed", color: "text-red-300", dot: "bg-red-500 animate-pulse" },
    monitoring: { label: "Monitoring", color: "text-amber-300", dot: "bg-amber-400" },
    none: { label: "No incidents listed", color: "text-slate-300", dot: "bg-slate-400" },
  }[presentation];
  return (
    <div className="mb-4">
      <div className="mb-3 border-b-2 border-brief-secondary pb-3"><h2 className="font-display text-2xl font-bold text-brief-ink">Live</h2><p className="mt-1 text-sm text-[#59655b]">Right now around town</p></div>
      <div className="mb-2 inline-flex items-center gap-2 rounded-md bg-slate-800 px-3 py-2"><span className={`h-2 w-2 shrink-0 rounded-full ${display.dot}`} /><span className={`text-xs ${display.color}`}>{display.label}</span></div>
      <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">
        {dataUpdatedAt && presentation !== "checking" && presentation !== "unavailable"
          ? `Listings checked ${new Date(dataUpdatedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Chicago" })} CT`
          : "Community incident listings"}
      </p>
    </div>
  );
};

// Compact sponsor section - half height version for V2
const PresentedBySectionCompact = ({ sponsor, marketData }: { sponsor: any; marketData: any }) => {
  const yoyChangeText = marketData?.yoy_change 
    ? `${marketData.yoy_change > 0 ? '+' : ''}${marketData.yoy_change.toFixed(1)}%`
    : null;
  const medianPriceText = marketData?.median_price
    ? `$${Math.round(marketData.median_price / 1000)}K`
    : null;

  return (
    <div className="rounded-xs bg-gradient-to-r from-muted/30 via-background to-primary/5 border border-border px-4 py-3">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Photo + Name */}
        <Link 
          to="/selling-lake-geneva"
          className="flex items-center gap-3 group"
        >
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center overflow-hidden border-2 border-background shadow-xs">
            {sponsor.logo_url ? (
              <img src={sponsor.logo_url} alt={`${sponsor.name} — Lake Geneva real estate sponsor logo`} width={40} height={40} className="w-full h-full object-cover" />
            ) : (
              <Home className="w-4 h-4 text-muted-foreground" />
            )}
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Presented by</p>
            <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
              {sponsor.name}
            </h3>
            {sponsor.zillow_rating && (
              <div className="flex items-center gap-1">
                <div className="flex">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star key={i} className={`w-2.5 h-2.5 ${i < Math.round(sponsor.zillow_rating) ? "fill-yellow-400 text-yellow-400" : "text-muted"}`} />
                  ))}
                </div>
                <span className="text-[10px] text-muted-foreground">{sponsor.zillow_review_count} reviews</span>
              </div>
            )}
          </div>
        </Link>

        {/* Right: Phone */}
        {sponsor.phone && (
          <a
            href={`tel:+1${sponsor.phone.replace(/\D/g, '')}`}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
            aria-label={`Call ${sponsor.name} at ${sponsor.phone}`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{sponsor.phone.replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3')}</span>
          </a>
        )}
      </div>
      
      {/* Market data footer - optional, very compact */}
      {(yoyChangeText || medianPriceText) && (
        <p className="text-[10px] text-muted-foreground mt-2 pt-2 border-t border-border">
          Lake Geneva homes
          {medianPriceText && <> · <span className="text-foreground font-medium">{medianPriceText}</span> median</>}
          {yoyChangeText && <> · <span className={marketData?.yoy_change > 0 ? 'text-green-600' : ''}>{yoyChangeText}</span> YoY</>}
        </p>
      )}
    </div>
  );
};

type Story = {
  id: string;
  title: string;
  event_date?: string | null | undefined;
  event_time?: string | null | undefined;
  performer?: string | null | undefined;
  metadata?: EventRow["metadata"];
  source?: EventRow["source"];
  content_website: string | null;
  content_lg_base: string | null;
  summary: string | null;
  category: string | null;
  publish_date: string | null;
  original_url: string | null;
  image_url: string | null;
  created_at: string;
  geo_tier?: number | null | undefined;
  geo_label?: string | null | undefined;
};

type Sponsor = {
  name: string;
  logo_url: string | null;
  website: string | null;
  placementId?: string | undefined;
  businessId?: string | undefined;
  category?: string | null | undefined;
  phone?: string | null | undefined;
  description?: string | null | undefined;
  email?: string | null | undefined;
  zillow_url?: string | null | undefined;
  zillow_rating?: number | null | undefined;
  zillow_review_count?: number | null | undefined;
  testimonial_quote?: string | null | undefined;
};

const getRelativeTime = (dateString?: string | null) => {
  if (!dateString) return null;
  const date = new Date(dateString);
  const diffMs = Date.now() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return '1 day ago';
  return `${diffDays} days ago`;
};

const getCategoryEmoji = (category: string | null) => {
  switch (category?.toLowerCase()) {
    case "news": return "📰";
    case "events": return "🎉";
    case "dining": return "🍽️";
    case "real_estate": return "🏡";
    case "community": return "🤝";
    case "schools": return "🏫";
    case "civic": return "🏛️";
    default: return "📍";
  }
};

// Geo label mapping for visual display
const GEO_TIER_LABELS = {
  1: { label: 'Lake Geneva', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300' },
  2: { label: 'Walworth', className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300' },
  0: { label: 'Wisconsin', className: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-500' },
} as const;

const LakeGenevaV2 = () => {
  const city = useCityConfig();
  const cityId = city.id;
  const [townNow, setTownNow] = useState<Date | null>(null);
  useEffect(() => {
    const sync = () => setTownNow(new Date());
    sync();
    const timer = window.setInterval(sync, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const localDateLabel = townNow ? townDateLabel(city.timezone, townNow) : null;
  const isMobile = useIsMobile();
  
  // View mode state for merged V1 features
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const section = resolveTownSection(searchParams.get("section"), location.hash);
  const selectSection = (next: TownSection) => {
    const params = new URLSearchParams(searchParams);
    params.set("section", next);
    if (next === "latest") params.delete("category");
    setSearchParams(params, { replace: true });
    if (next === "latest") setViewMode("all");
    document.getElementById("town-sections")?.scrollIntoView({ block: "start", behavior: "instant" });
  };
  const [activeCategory, setActiveCategory] = useState<'all' | string>('all');
  const [viewMode, setViewMode] = useState<'all' | 'topic' | 'recent'>('all');
  const [newUpdatesCount, setNewUpdatesCount] = useState(0);
  const previousFeedIdsRef = useRef<Set<string>>(new Set());
  const [mobileViewDropdownOpen, setMobileViewDropdownOpen] = useState(false);

  useEffect(() => {
    getReferralSource();
  }, []);

  useEffect(() => {
    const anchor = location.hash.replace(/^#/, "");
    if (section === "explore" && ["know-the-lake", "community", "town-explore"].includes(anchor)) {
      requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView({ block: "start" }));
    }
  }, [section, location.hash]);

  // Deep linking: handle ?category=events URL params
  useEffect(() => {
    const categoryParam = searchParams.get('category');
    if (categoryParam && categoryOrder.includes(categoryParam.toLowerCase())) {
      setActiveCategory(categoryParam.toLowerCase());
      setViewMode('topic');
    }
  }, [searchParams]);

  // Scroll to story helper
  const scrollToStory = (storyId: string) => {
    const el = document.getElementById(`story-${storyId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const { stories, storiesLoading, storiesError, refetchStories } = useLocalFeed();

  // Query sponsor
  const { data: sponsor } = useQuery({
    queryKey: ["public-sponsor", cityId],
    enabled: cityId === "default",
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];
      const { data, error } = await supabase
        .from("ad_placements")
        .select(`
          id,
          business_id,
          business:business_profiles(name, logo_url, website, category, phone, description, email, zillow_url, zillow_rating, zillow_review_count, testimonial_quote)
        `)
        .eq("slot_id", "newsletter_header")
        .eq("status", "active")
        .lte("start_date", today)
        .gte("end_date", today)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        return { 
          ...data.business, 
          placementId: data.id, 
          businessId: data.business_id 
        } as Sponsor & { placementId: string; businessId: string };
      }
      // Fallback: always-on Gina Nocek card when no paid placement is active.
      // The site is a real-estate funnel; "Presented by" should never be empty.
      const { data: fallback } = await supabase
        .from("business_profiles")
        .select("name, logo_url, website, category, phone, description, email, zillow_url, zillow_rating, zillow_review_count, testimonial_quote")
        .eq("id", "db06b0ce-2fe3-4a01-a870-7f2aef1913a6")
        .maybeSingle();
      return fallback ? {
        ...fallback,
        placementId: "fallback-gina",
        businessId: "db06b0ce-2fe3-4a01-a870-7f2aef1913a6",
        _isFallback: true,
      } as Sponsor & { placementId: string; businessId: string } : null;
    },
    staleTime: 300000,
  });

  // Query real estate market data
  const { data: marketData } = useQuery({
    queryKey: ["market-data", cityId],
    enabled: cityId === "default",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("real_estate_metrics")
        .select("yoy_change, zip_code, median_price")
        .eq("zip_code", "53147")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    staleTime: 3600000,
  });


  // Track new updates for "Recent" badge
  useEffect(() => {
    if (stories.length === 0) return;
    
    const currentIds = new Set(stories.map((s: Story) => s.id));
    const previousIds = previousFeedIdsRef.current;
    
    if (previousIds.size > 0) {
      const newItems = [...currentIds].filter(id => !previousIds.has(id));
      if (newItems.length > 0 && viewMode !== 'recent') {
        setNewUpdatesCount(prev => prev + newItems.length);
      }
    }
    
    previousFeedIdsRef.current = currentIds;
  }, [stories, viewMode]);

  // Categories that shouldn't dominate the hero slot — routine recurring bar/dining specials
  const LOW_PRIORITY_LEAD_CATEGORIES = new Set(['nightlife', 'dining', 'entertainment']);

  // Filter stories based on view mode and category
  const getFilteredStories = () => {
    if (viewMode === 'topic' && activeCategory !== 'all') {
      return stories.filter((s: Story) =>
        (s.category || '').toLowerCase() === activeCategory.toLowerCase()
      );
    }
    if (viewMode === 'recent') {
      // Pure chronological by created_at
      return [...stories].sort((a: Story, b: Story) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }
    // 'all' mode: lift the first non-nightlife/dining story into the hero slot
    // so the front page doesn't lead with a recurring bar special.
    if (stories.length > 1) {
      const leadCat = (stories[0].category || '').toLowerCase();
      if (LOW_PRIORITY_LEAD_CATEGORIES.has(leadCat)) {
        const swapIdx = stories.findIndex(
          (s) => !LOW_PRIORITY_LEAD_CATEGORIES.has((s.category || '').toLowerCase())
        );
        if (swapIdx > 0) {
          const reordered = [...stories];
          const [promoted] = reordered.splice(swapIdx, 1);
          reordered.unshift(promoted);
          return reordered;
        }
      }
    }
    return stories;
  };

  const filteredStories = getFilteredStories();

  // Dot navigator: one dot per story card rendered on this page, in order.
  const dotStories = (filteredStories as Story[]).slice(0, 24).map((s) => ({
    id: s.id,
    title: s.title,
    geo_tier: s.geo_tier ?? null,
  }));
  const { activeIndex: dotActiveIndex, readIds: dotReadIds } = useActiveStoryIndex(
    dotStories.map((s) => s.id),
    isMobile,
  );
  const jumpToDotStory = (index: number) => {
    const story = dotStories[index];
    if (!story) return;
    scrollToStory(story.id);
    void trackStoryEvent({
      pillar: pillarFromCategory((filteredStories as Story[])[index]?.category),
      eventType: "homepage_click",
      entityType: "content_queue",
      entityId: story.id,
      metadata: { surface: "dots", position: index },
    });
  };



  // Read today's brief's mentioned_story_ids so the pyramid doesn't re-show
  // the same headlines the prose brief already named. Falls back to no-dedupe
  // if the brief hasn't been generated yet today.
  const todayCT = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const { data: briefMentionedIds = [] } = useQuery({
    queryKey: ["daily-brief-mentioned-ids", todayCT, cityId],
    queryFn: async () => {
      const { data } = await supabase
        .from("daily_briefs")
        .select("mentioned_story_ids")
        .eq("brief_date", todayCT)
        .eq("status", "published")
        .eq("city_id", cityId)
        .maybeSingle();
      return (data?.mentioned_story_ids as string[] | null) ?? [];
    },
    staleTime: 5 * 60_000,
  });

  // Stories filtered for the lead-pyramid (skip ones already named in the
  // brief). If dedupe would leave us with fewer than 3, fall back to the
  // original list so the section never renders as empty chrome on quiet days.
  const pyramidStories = (() => {
    if (!briefMentionedIds || briefMentionedIds.length === 0) return filteredStories;
    const mentioned = new Set(briefMentionedIds);
    const deduped = filteredStories.filter((s: any) => !mentioned.has(s.id));
    return deduped.length >= 3 ? deduped : filteredStories;
  })();

  // Group stories by category for topic mode
  const getStoriesByCategory = () => {
    const grouped: Record<string, Story[]> = {};
    const cats = activeCategory === 'all' ? categoryOrder : [activeCategory];
    
    for (const cat of cats) {
      const catStories = stories.filter((s: Story) => 
        (s.category || '').toLowerCase() === cat.toLowerCase()
      );
      if (catStories.length > 0) {
        grouped[cat] = catStories;
      }
    }
    return grouped;
  };

  return (
    <PageShell fullWidth>
      <PageMeta
        title={`${city.site_name} – Local News, Events & Community`}
        description={`Find local news, events, businesses, dining and community updates in ${city.city_name}.`}
        path="/"
        ogImage={HOME_SOCIAL_IMAGE}
        keywords={LG_ALL_KEYWORDS}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          "name": city.site_name,
          "url": `${getSiteOrigin()}/`
        }}
      />
      <StickySubscribeBanner />
      <LocalDiscovery stories={stories} now={townNow} />
      {/* Three-Column Layout - Full width responsive with generous spacing */}
      <div className="mx-auto w-full max-w-[1500px] px-4 sm:px-6 xl:px-8 pb-6">
        <TownSectionNav active={section} onChange={selectSection} />
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[250px_minmax(0,1fr)_270px] 2xl:grid-cols-[280px_minmax(0,1fr)_300px]">
          
          {/* ========== LEFT COLUMN: LIVE (LOCKED) ========== */}
          <aside id="town-live" aria-label="Live — right now" className={(section === "live" ? "block" : "hidden xl:block") + " min-w-0 xl:border-r xl:border-[#ded9cb]"}>
            <div className="xl:sticky xl:top-[90px]">
              <div className="space-y-4 xl:max-h-[calc(100vh-100px)] xl:overflow-y-auto xl:pr-4">
                {/* LIVE Header with dynamic indicator */}
                <LiveColumnHeader />

                {/* Sponsor spotlight — pinned to top of left rail for visibility */}
                {/* Weather: current + 3-day forecast */}
                <div className="bg-stone-50 rounded-md border border-slate-200 px-3 py-2.5">
                  <WeatherWidget />
                </div>
                
                {/* Live Incidents */}
                <LiveIncidentsSidebar />
                <HappeningTodayWidget />

                {cityId === "default" && <GinaNeighborCard />}

                {/* Shore Path Guide */}
                {cityId === "default" && <Link
                  to="/guides/lake-geneva-shore-path"
                  className="block rounded-md border border-slate-200 bg-gradient-to-br from-sky-50 to-stone-50 p-4 hover:border-blue-500 transition-colors"
                >
                  <p className="text-[10px] font-mono uppercase tracking-widest text-lake-deep">Featured Guide</p>
                  <p className="mt-1 font-display text-base text-slate-900 leading-snug">Walk the Shore Path</p>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{SHORE_PATH_MAP_MILES} miles on the official map — parking, short walks, and 16 narrated stops.</p>
                  <span className="mt-2 inline-block text-xs font-medium text-blue-600">Open the guide →</span>
                </Link>}

                {/* Market snapshot — keeps Gina's real-estate angle in the left rail */}
                {cityId === "default" && <LakeGenevaByNumbers />}
              </div>
            </div>
          </aside>

          {/* ========== CENTER COLUMN: LATEST (SCROLLABLE) ========== */}
          <div className={(section === "latest" || section === "explore" ? "block" : "hidden xl:block") + " min-w-0"}>
            {section === "explore" ? (
              <section id="town-explore" aria-label="Explore your hometown" className="scroll-mt-24 min-w-0">
                <div className="mb-5 border-b-2 border-[#8b7964] pb-3">
                  <h2 className="font-display text-2xl font-bold text-brief-ink">Explore your hometown</h2>
                  <p className="mt-1 text-sm leading-relaxed text-[#59655b]">Local favorites, stories and everyday discoveries.</p>
                </div>
                <TownDiscoveries full />
                <div aria-label="Browse local categories" className="mb-5 grid grid-cols-2 gap-2">
                  {[{label:"Food & drink",path:"/eats"},{label:"Local shops & services",path:"/directory"},{label:"Things to do",path:"/events"},{label:"Local jobs",path:"/jobs"},{label:"Local offers",path:"/deals"},{label:"Our community",path:"/community/local-love"},...(cityId==="default"?[{label:"History & local guides",path:"/guides"},{label:"Life around the lake",path:"/guides/lake-geneva-shore-path"}]:[])].map(item=><Link key={item.path} to={item.path} className="flex min-h-12 items-center rounded-lg border border-[#ded9cb] bg-[#fffdf8] px-3 py-2 text-sm font-semibold text-brief-accent hover:bg-brief-selected">{item.label}</Link>)}
                </div>
                <div id="community" className="scroll-mt-24">
                  <BusinessStoryBlock />
                  <CommunityDeskBlock />
                  {cityId === "default" && <><LakeBeatLine /><HistoryTodayBlock /><ShorePathRegisterBlock /></>}
                </div>
                <NowHiringWidget />
              </section>
            ) : (
          <section aria-label="Latest — around town" className="min-w-0 w-full">
            {/* LATEST Header - L-L-L mnemonic consistency */}
            <div id="latest" className="scroll-mt-24 pb-3 border-b-2 border-brief-secondary mb-4">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-2xl font-bold text-brief-ink">Latest</h2>
                <span className="text-xs text-[#59655b]">Around town</span>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                What locals should know{localDateLabel && <> · <span data-latest-date>{localDateLabel}</span></>}
              </p>
              {stories.length > 0 && (() => {
                const newest = stories.reduce((acc: number, s: any) => {
                  const t = new Date(s.created_at).getTime();
                  return t > acc ? t : acc;
                }, 0);
                const hoursAgo = (Date.now() - newest) / 36e5;
                // Quiet-hours aware: overnight (8pm–8am) and weekends, sources
                // post less. Use 24h stale threshold then; 12h on business days.
                const now = new Date();
                const hour = now.getHours();
                const day = now.getDay(); // 0=Sun, 6=Sat
                const isQuietWindow = hour >= 20 || hour < 8 || day === 0 || day === 6;
                const threshold = isQuietWindow ? 24 : 12;
                const isStale = hoursAgo >= threshold;
                return (
                  <p className={`text-[10px] font-mono mt-1 ${isStale ? 'text-amber-700 font-semibold' : 'text-green-700'}`}>
                    {isStale ? '⚠ ' : '● '}Last new story: {getRelativeTime(new Date(newest).toISOString())}
                  </p>
                );
              })()}
            </div>

            {/* The daily edition is independent of the live feed. Even when
                there are no stories or a feed request fails, keep this entry point. */}
            {viewMode === 'all' && (
              <TodaysBriefBlock stories={stories.slice(0, 12)} storiesLoading={storiesLoading} storiesFailed={!!storiesError} />
            )}

            {viewMode === "all" && <>
              <TownDiscoveries onExplore={() => selectSection("explore")} />
              <CommunityDeskBlock compact />
            </>}

            {/* AT-A-GLANCE: Quick-scan bullet list (V1 feature) */}
            {!storiesLoading && stories.length > 0 && (() => {
              // Prefer news/civic/community/schools/events/weather over routine bar specials
              const sorted = [...stories].sort((a, b) => {
                const aLow = LOW_PRIORITY_LEAD_CATEGORIES.has((a.category || '').toLowerCase()) ? 1 : 0;
                const bLow = LOW_PRIORITY_LEAD_CATEGORIES.has((b.category || '').toLowerCase()) ? 1 : 0;
                return aLow - bLow;
              });
              // Dedupe against the brief bullets and the lead pyramid rendered just
              // below — on a small news day the same 3 stories otherwise appear here,
              // in the brief, AND as the hero, which reads as less news, not more.
              const shownElsewhere = new Set([
                ...briefMentionedIds,
                ...pyramidStories.slice(0, 3).map((s: Story) => s.id),
              ]);
              const deduped = sorted.filter((s) => !shownElsewhere.has(s.id));
              const newsFirst = deduped.length >= 3 ? deduped : sorted;
              return (
              <div className="mb-6 p-4 bg-slate-50 border border-slate-200 rounded-xs">
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-3">
                  AT A GLANCE
                </p>
                <ul className="space-y-2">
                  {newsFirst.slice(0, 5).map((story: Story) => (
                    <li key={story.id} className="flex items-start gap-2">
                      <span className="text-slate-500 mt-0.5">•</span>
                      <button
                        onClick={() => scrollToStory(story.id)}
                        className="text-left text-sm text-slate-800 hover:text-blue-700 line-clamp-1 flex-1"
                      >
                        {story.title}
                      </button>
                      <span className="text-[10px] text-slate-500 whitespace-nowrap">
                        {getRelativeTime(story.created_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              );
            })()}

            {/* Mobile-only: full-screen swipeable story reel */}
            {isMobile && stories.length > 2 && (
              <Link
                to="/reel"
                className="mb-6 flex items-center justify-between gap-3 rounded-lg bg-slate-800 px-4 py-4 text-white"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">Swipe the Brief</span>
                  <span className="mt-0.5 block text-xs text-slate-300">
                    {stories.length} local stories, one flick at a time
                  </span>
                </span>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <ChevronUp className="h-5 w-5" />
                </span>
              </Link>
            )}

            {/* VIEW MODE TOGGLE - sticky (V1 feature) */}

            <div className="bg-brief-paper py-3 border-b border-[#ded9cb] mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                {/* Desktop: Toggle Pills */}
                {!isMobile ? (
                  <div className="flex items-center gap-1 bg-slate-100 rounded-xs p-1">
                    <button
                      onClick={() => setViewMode('all')}
                      className={`rounded-xs px-3 py-1.5 text-xs font-mono uppercase tracking-wider transition-colors ${
                        viewMode === 'all'
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      All
                    </button>
                    <button
                      onClick={() => setViewMode('topic')}
                      className={`rounded-xs px-3 py-1.5 text-xs font-mono uppercase tracking-wider transition-colors ${
                        viewMode === 'topic'
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      By Topic
                    </button>
                    <button
                      onClick={() => {
                        setViewMode('recent');
                        setNewUpdatesCount(0);
                      }}
                      className={`rounded-xs px-3 py-1.5 text-xs font-mono uppercase tracking-wider transition-colors flex items-center gap-1.5 ${
                        viewMode === 'recent'
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      Recent
                      {newUpdatesCount > 0 && viewMode !== 'recent' && (
                        <span className="h-4 min-w-[16px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold">
                          {newUpdatesCount > 9 ? '9+' : newUpdatesCount}
                        </span>
                      )}
                    </button>
                  </div>
                ) : (
                  /* Mobile: Dropdown */
                  <div className="relative">
                    <button
                      onClick={() => setMobileViewDropdownOpen(!mobileViewDropdownOpen)}
                      className="flex items-center gap-2 bg-slate-100 rounded-xs px-3 py-2 text-xs font-mono uppercase tracking-wider text-slate-700"
                    >
                      {viewMode === 'all' ? 'All Stories' : viewMode === 'topic' ? 'By Topic' : 'Most Recent'}
                      {newUpdatesCount > 0 && viewMode !== 'recent' && (
                        <span className="h-4 min-w-[16px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold">
                          {newUpdatesCount > 9 ? '9+' : newUpdatesCount}
                        </span>
                      )}
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    {mobileViewDropdownOpen && (
                      <div className="absolute top-full left-0 mt-1 bg-white border border-slate-200 rounded-xs shadow-lg z-30">
                        {(['all', 'topic', 'recent'] as const).map((mode) => (
                          <button
                            key={mode}
                            onClick={() => {
                              setViewMode(mode);
                              if (mode === 'recent') setNewUpdatesCount(0);
                              setMobileViewDropdownOpen(false);
                            }}
                            className={`block w-full text-left px-4 py-2 text-xs font-mono uppercase tracking-wider ${
                              viewMode === mode ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {mode === 'all' ? 'All Stories' : mode === 'topic' ? 'By Topic' : 'Most Recent'}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Category Pills (topic mode only) */}
                {viewMode === 'topic' && (
                  <div className="flex flex-wrap gap-2">
                    {['all', ...categoryOrder].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setActiveCategory(cat)}
                        className={`rounded-xs px-2.5 py-1 text-[11px] font-mono uppercase border transition-colors ${
                          activeCategory === cat
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-white text-slate-600 border-slate-200 hover:border-blue-500"
                        }`}
                      >
                        {cat === 'all' ? 'All' : cat.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Mobile dot navigator — one dot per story, colour = locality */}
              {isMobile && dotStories.length >= 4 && (
                <StoryDots
                  className="mt-2"
                  stories={dotStories}
                  activeIndex={dotActiveIndex}
                  readIds={dotReadIds}
                  onJump={jumpToDotStory}
                  tone="light"
                />
              )}
            </div>


            {/* Lead stories - pyramid: first full-width, second+third side by side */}
            {/* Show pyramid only in 'all' mode, hide in 'recent' mode for pure chronological */}
            {!storiesLoading && filteredStories.length > 0 && viewMode !== 'recent' && viewMode !== 'topic' && (
              <div className="mb-6 space-y-5">
                {/* Sunday "week in review" — self-hides outside its 4-day window */}
                <WeeklyRecapBlock />
                {/* First story - FULL WIDTH, dominant header photo.
                    Uses pyramidStories so we don't re-show stories the brief already named. */}
                {pyramidStories[0] && (() => {
                  const story = pyramidStories[0];
                  const time = getRelativeTime(story.publish_date || story.created_at);
                  let source: string | null = (story as any).source?.name || null;
                  if (!source && story.original_url) {
                    try {
                      const url = new URL(story.original_url);
                      source = url.hostname.replace(/^www\./, '');
                    } catch {}
                  }
                  return (
                    <div id={`story-${story.id}`}>
                      <StoryCard
                        key={story.id}
                        id={story.id}
                        title={story.title}
                        summary={story.event_date?eventGuide({...story,event_date:story.event_date??null,event_time:story.event_time??null}).lead:story.summary}
                        imageUrl={story.image_url}
                        category={story.category}
                        url={story.original_url}
                        internalPath={discoveryPath(story)}
                        geoTier={story.geo_tier}
                        geoLabel={story.geo_label}
                        meta={{ time, source }}
                        featured
                        priority
                      />
                    </div>
                  );
                })()}

                {/* Second + Third stories - side by side */}
                {pyramidStories.length > 1 && (
                  <div className="grid gap-5 sm:grid-cols-2">
                    {[pyramidStories[1], pyramidStories[2]].filter(Boolean).map((story) => {
                      const time = getRelativeTime(story.publish_date || story.created_at);
                      let source: string | null = (story as any).source?.name || null;
                      if (!source && story.original_url) {
                        try {
                          const url = new URL(story.original_url);
                          source = url.hostname.replace(/^www\./, '');
                        } catch {}
                      }
                      return (
                        <div key={story.id} id={`story-${story.id}`}>
                          <StoryCard
                            id={story.id}
                            title={story.title}
                            summary={story.event_date?eventGuide({...story,event_date:story.event_date??null,event_time:story.event_time??null}).lead:story.summary}
                            imageUrl={story.image_url}
                            category={story.category}
                            url={story.original_url}
                        internalPath={discoveryPath(story)}
                            geoTier={story.geo_tier}
                            geoLabel={story.geo_label}
                            meta={{ time, source }}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Horizontal rule after lead stories */}
            {!storiesLoading && filteredStories.length > 2 && viewMode === 'all' && (
              <div className="border-t border-border mb-6" />
            )}


            {/* Sponsor Section */}
            {cityId === 'default' && sponsor && viewMode === 'all' && (
              <div className="mb-8">
                <PresentedBySectionCompact sponsor={sponsor} marketData={marketData} />
              </div>
            )}

            {/* Quiet day notice - shows when lead stories are stale */}
            {!storiesLoading && stories.length > 0 && stories.filter((s: any) => s._isFresh).length < 2 && viewMode === 'all' && (
              <div className="text-center py-6 mb-6 bg-[#fffdf8] border border-[#ded9cb] rounded-xl">
                <p className="text-slate-700 text-base mb-1">Fewer new headlines in {city.city_name} today</p>
                <p className="text-slate-500 text-sm">There’s still plenty to discover around town.</p>
                <p className="text-xs font-mono text-slate-500 mt-5 uppercase tracking-wider">
                  Recent stories below ↓
                </p>
              </div>
            )}

            {/* Story Grid - respects viewMode */}
            {storiesLoading ? (
              <div className="text-center py-16 text-slate-500">Loading today's stories...</div>
            ) : storiesError ? (
              /* A failed query must never masquerade as a quiet news day —
                 that turns an outage into "this town has no news". */
              <div className="text-center py-16">
                <p className="text-slate-900 font-medium mb-2">We're having trouble loading stories</p>
                <p className="text-slate-500 text-sm">
                  This is on us, not a quiet news day.
                </p>
                <button type="button" onClick={() => void refetchStories()} className="mt-4 min-h-10 rounded-md border border-slate-300 px-4 text-sm text-slate-800 hover:bg-stone-50">Try again</button>
              </div>
            ) : filteredStories.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-slate-900 font-medium mb-2">No stories yet</p>
                <p className="text-slate-500 text-sm">Check back later for updates.</p>
              </div>
            ) : viewMode === 'all' && filteredStories.length > 3 ? (
              /* ALL MODE: section-divided "More from today" + "Catching Up" tail */
              (() => {
                const rest = filteredStories.slice(3);
                const SEVENTY_TWO_H = 72 * 60 * 60 * 1000;
                const nowMs = Date.now();
                const fresh: Story[] = [];
                const stale: Story[] = [];
                for (const s of rest) {
                  const ts = new Date(s.publish_date || s.created_at).getTime();
                  if (nowMs - ts > SEVENTY_TWO_H) stale.push(s);
                  else fresh.push(s);
                }

                // Section labels for category dividers
                const SECTION_LABELS: Record<string, string> = {
                  news: 'Local News',
                  civic: 'Civic',
                  business: 'Business',
                  dining: 'Food & Drink',
                  events: 'Events',
                  community: 'Community',
                  schools: 'Schools',
                  real_estate: 'Real Estate',
                };
                const SECTION_ORDER = [
                  'news', 'civic', 'business', 'real_estate',
                  'dining', 'events', 'community', 'schools',
                ];
                const grouped: Record<string, Story[]> = {};
                for (const s of fresh) {
                  const k = (s.category || 'other').toLowerCase();
                  (grouped[k] = grouped[k] || []).push(s);
                }
                const orderedKeys = [
                  ...SECTION_ORDER.filter((k) => grouped[k]?.length),
                  ...Object.keys(grouped).filter((k) => !SECTION_ORDER.includes(k)),
                ];

                const renderHeadline = (story: Story) => {
                  const time = getRelativeTime(story.publish_date || story.created_at);
                  let source: string | null = (story as any).source?.name || null;
                  if (!source && story.original_url) {
                    try { source = new URL(story.original_url).hostname.replace(/^www\./, ''); } catch {}
                  }
                  const isException = story.geo_tier === 2 || story.geo_tier === 0;
                  const exceptionLabel =
                    story.geo_tier === 2 ? 'Walworth' : story.geo_tier === 0 ? 'Wisconsin' : null;
                  return (
                    <li key={story.id} id={`story-${story.id}`}>
                      <a
                        href={discoveryPath(story)}
                        className="group flex items-start gap-3 py-3 hover:bg-slate-50/60 -mx-2 px-2 rounded-xs transition-colors"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300 group-hover:bg-[var(--shore-terracotta)] transition-colors" />
                         <div className="flex-1 min-w-0">
                          <h3
                            className="text-[15px] sm:text-base text-slate-900 leading-snug group-hover:text-slate-600 transition-colors"
                            style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 700 }}
                          >
                            {story.title}
                          </h3>
                          <p className="mt-0.5 text-[12px] text-slate-500 flex items-center gap-x-1.5 flex-wrap">
                            {isException && exceptionLabel && (
                              <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider rounded-sm border bg-amber-50 text-amber-700 border-amber-200">
                                {exceptionLabel}
                              </span>
                            )}
                            {source && <span>{source}</span>}
                            {source && time && <span className="text-slate-500">·</span>}
                            {time && <span>{time}</span>}
                          </p>
                        </div>
                      </a>
                    </li>
                  );
                };

                let headlineCounter = 0;

                return (
                  <>
                    {fresh.length > 0 && (
                      <section className="mt-2">
                        <div className="flex items-baseline justify-between mb-3 pb-2 border-b border-slate-200">
                          <h2
                            className="text-[11px] uppercase tracking-[0.18em] text-slate-700 font-semibold"
                            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                          >
                            More from today
                          </h2>
                          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">
                            {fresh.length} {fresh.length === 1 ? 'story' : 'stories'}
                          </span>
                        </div>

                        {orderedKeys.map((key, sectionIdx) => {
                          const label = SECTION_LABELS[key] || key.replace(/_/g, ' ');
                          const items = grouped[key];
                          const insertCta =
                            sectionIdx > 0 &&
                            sectionIdx < orderedKeys.length - 1 &&
                            headlineCounter >= 8 &&
                            headlineCounter < 16;
                          headlineCounter += items!.length;
                          // Up to 2 items per section get full image cards — but only
                          // stories with a real photo. Stock-fallback stories render as
                          // compact headline rows instead: repeated category stock art
                          // across unrelated stories reads as filler, not coverage.
                          const cardItems = items!.filter((s: Story & { _hasRealImage?: boolean | undefined }) => s._hasRealImage).slice(0, 2);
                          const cardIds = new Set(cardItems.map((s: Story) => s.id));
                          const tailItems = items!.filter((s: Story) => !cardIds.has(s.id));
                          return (
                            <div key={key} className="mb-7">
                              {insertCta && (
                                <div className="mb-5">
                                  <InlineSubscribeCTA />
                                </div>
                              )}
                              <h3 className="text-[10px] font-mono uppercase tracking-[0.18em] text-slate-500 mb-3">
                                {label}
                              </h3>
                              {cardItems.length > 0 && (
                                <div className="grid gap-5 sm:grid-cols-2 mb-3">
                                  {cardItems.map((story) => {
                                    const time = getRelativeTime(story.publish_date || story.created_at);
                                    let source: string | null = (story as any).source?.name || null;
                                    if (!source && story.original_url) {
                                      try { source = new URL(story.original_url).hostname.replace(/^www\./, ''); } catch {}
                                    }
                                    return (
                                      <div key={story.id} id={`story-${story.id}`}>
                                        <StoryCard
                                          id={story.id}
                                          title={story.title}
                                          summary={story.event_date?eventGuide({...story,event_date:story.event_date??null,event_time:story.event_time??null}).lead:story.summary}
                                          imageUrl={story.image_url}
                                          category={story.category}
                                          url={story.original_url}
                        internalPath={discoveryPath(story)}
                                          geoTier={story.geo_tier}
                                          geoLabel={story.geo_label}
                                          meta={{ time, source }}
                                        />
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                              {tailItems.length > 0 && (
                                <ul className="divide-y divide-slate-100 border-t border-slate-100">
                                  {tailItems.map(renderHeadline)}
                                </ul>
                              )}
                            </div>
                          );
                        })}
                      </section>
                    )}

                    {stale.length > 0 && (
                      <section className="mt-8 pt-6 border-t-2 border-slate-200">
                        <div className="flex items-baseline justify-between mb-2">
                          <h2
                            className="text-[11px] uppercase tracking-[0.18em] text-slate-500 font-semibold"
                            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                          >
                            Catching up
                          </h2>
                          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">
                            Earlier this week
                          </span>
                        </div>
                        <ul className="divide-y divide-slate-100">
                          {stale.map((story) => {
                            const time = getRelativeTime(story.publish_date || story.created_at);
                            let source: string | null = (story as any).source?.name || null;
                            if (!source && story.original_url) {
                              try { source = new URL(story.original_url).hostname.replace(/^www\./, ''); } catch {}
                            }
                            return (
                              <li key={story.id} id={`story-${story.id}`}>
                                <a
                                  href={discoveryPath(story)}
                                  className="group flex items-baseline gap-2 py-2 hover:bg-slate-50/60 -mx-2 px-2 rounded-xs transition-colors"
                                >
                                  <span className="flex-1 min-w-0 text-[13.5px] text-slate-600 group-hover:text-slate-900 leading-snug truncate">
                                    {story.title}
                                  </span>
                                  <span className="shrink-0 text-[11px] font-mono text-slate-500 uppercase">
                                    {source || time}
                                  </span>
                                </a>
                              </li>
                            );
                          })}
                        </ul>
                      </section>
                    )}
                  </>
                );
              })()
            ) : viewMode === 'topic' ? (
              /* TOPIC MODE: Grouped by category with headers */
              <div className="space-y-8">
                {Object.entries(getStoriesByCategory()).map(([category, catStories]) => (
                  <div key={category}>
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-4 pb-2 border-b border-slate-200">
                      {category.replace('_', ' ')} ({catStories.length})
                    </h3>
                    <div className="grid gap-5 sm:grid-cols-2">
                      {catStories.map((story: Story) => {
                        const time = getRelativeTime(story.publish_date || story.created_at);
                        let source: string | null = (story as any).source?.name || null;
                        if (!source && story.original_url) {
                          try {
                            const url = new URL(story.original_url);
                            source = url.hostname.replace(/^www\./, '');
                          } catch {}
                        }
                        return (
                          <div key={story.id} id={`story-${story.id}`}>
                            <StoryCard
                              id={story.id}
                              title={story.title}
                              summary={story.event_date?eventGuide({...story,event_date:story.event_date??null,event_time:story.event_time??null}).lead:story.summary}
                              imageUrl={story.image_url}
                              category={story.category}
                              url={story.original_url}
                        internalPath={discoveryPath(story)}
                              geoTier={story.geo_tier}
                              geoLabel={story.geo_label}
                              meta={{ time, source }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : viewMode === 'recent' ? (
              /* RECENT MODE: Pure chronological feed */
              <div className="grid gap-5 sm:grid-cols-2">
                {filteredStories.map((story: Story, idx: number) => {
                  const time = getRelativeTime(story.publish_date || story.created_at);
                  let source: string | null = (story as any).source?.name || null;
                  if (!source && story.original_url) {
                    try {
                      const url = new URL(story.original_url);
                      source = url.hostname.replace(/^www\./, '');
                    } catch {}
                  }
                  return (
                    <div key={story.id} id={`story-${story.id}`}>
                      <StoryCard
                        id={story.id}
                        title={story.title}
                        summary={story.event_date?eventGuide({...story,event_date:story.event_date??null,event_time:story.event_time??null}).lead:story.summary}
                        imageUrl={story.image_url}
                        category={story.category}
                        url={story.original_url}
                        internalPath={discoveryPath(story)}
                        geoTier={story.geo_tier}
                        geoLabel={story.geo_label}
                        meta={{ time, source }}
                      />
                      {/* Single inline subscribe CTA mid-feed. One is enough: the
                          header button, sticky banner, and bottom form already ask —
                          repeating every 6 stories tipped the page from inviting to pushy. */}
                      {idx === 5 && idx < filteredStories.length - 1 && (
                        <div className="mt-5 sm:col-span-2">
                          <InlineSubscribeCTA />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : null}

          </section>
            )}
          </div>

          {/* Later is the planning column on desktop and a dedicated panel on phones. */}
          <aside id="town-later" aria-label="Later — make a plan" className={(section === "later" ? "block" : "hidden xl:block") + " min-w-0 xl:border-l xl:border-[#ded9cb]"}>
            <div className="xl:sticky xl:top-[90px]">
              <div className="space-y-4 xl:max-h-[calc(100vh-100px)] xl:overflow-y-auto xl:pl-4">
                <div className="mb-4 border-b-2 border-[#ad865c] pb-3">
                  <h2 className="font-display text-2xl font-bold text-brief-ink">Later</h2>
                  <p className="mt-1 text-sm text-[#59655b]">Make a plan</p>
                </div>
                <div className="grid grid-cols-2 gap-2 xl:grid-cols-1">
                  <Link to="/events?when=weekend" className="flex min-h-11 items-center rounded-lg border border-[#ded9cb] bg-[#fffdf8] px-3 text-sm font-semibold text-[#765b48] hover:bg-[#f3efe5]">This weekend →</Link>
                  <Link to="/events?category=music" className="flex min-h-11 items-center rounded-lg border border-[#ded9cb] bg-[#fffdf8] px-3 text-sm font-semibold text-[#765b48] hover:bg-[#f3efe5]">Live music →</Link>
                  {cityId === "default" && <Link to="/eats/fish-fry" className="flex min-h-11 items-center rounded-lg border border-[#ded9cb] bg-[#fffdf8] px-3 text-sm font-semibold text-[#765b48] hover:bg-[#f3efe5]">Friday fish fry →</Link>}
                  <Link to="/saved" className="flex min-h-11 items-center rounded-lg border border-[#ded9cb] bg-[#fffdf8] px-3 text-sm font-semibold text-[#765b48] hover:bg-[#f3efe5]">My plans →</Link>
                </div>
                <RightRailTemporal />
                <EditorialLaterRail />
                <Link to="/submit?kind=event" className="inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent hover:underline">Have an event to share? →</Link>
              </div>
            </div>
          </aside>
        </div>

        <section id="subscribe" className="mx-auto mt-8 max-w-xl scroll-mt-24 rounded-xl border border-[#ded9cb] bg-[#fffdf8] px-5 py-7 text-center sm:px-8">
          <p className="text-xs font-semibold text-[#9b5948]">A little note from home</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-brief-ink">Get the Brief in your inbox</h2>
          <p className="mt-2 mb-5 text-sm leading-relaxed text-[#59655b]">Local stories and weekend plans, delivered free to your inbox.</p>
          <BriefSubscribeForm placement="v2-footer" />
        </section>
        
        {/* Reader mailbox — suggestion box */}
        <div className="mt-12">
          <SuggestionBoxCard />
        </div>
      </div>
    </PageShell>
  );
};

export default LakeGenevaV2;
