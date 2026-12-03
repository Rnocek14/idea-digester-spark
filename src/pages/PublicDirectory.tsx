import PublicBusinessStories from "@/components/PublicBusinessStories";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link, useNavigate, useSearchParams } from "@/lib/router-compat";
import { useCityConfig } from "@/hooks/useCityConfig";
import { placeSearchScore } from "@/lib/localSearchRanking";
import { placeTypeLabels } from "@/lib/placeCategories";
import { isDiningPlace } from "@/lib/residentFlow";
import { publicRecordId } from "@/lib/localSharing";
import ShareLocalRecord from "@/components/ShareLocalRecord";
import FavoritePlaceButton from "@/components/FavoritePlaceButton";
import { Search } from "lucide-react";
import PageShell from "@/components/PageShell";
import { PageMeta } from "@/components/PageMeta";
import { LG_CORE_KEYWORDS, LG_GEO_KEYWORDS } from "@/lib/seoKeywords";

type Business = {
  id: string;
  name: string;
  category: string | null;
  categories: string[] | null;
  description: string | null;
  logo_url: string | null;
  website: string | null;
  phone: string | null;
  address: string | null;
  status: string;
  is_featured: boolean | null;
};

type BusinessWithSponsor = Business & {
  is_sponsor: boolean;
  placementId?: string | undefined;
};

const PublicDirectory = () => {
  const navigate = useNavigate();
  const city = useCityConfig();
  const [params,setParams] = useSearchParams();
  const placeParam=params.get("place");
  const placeId=publicRecordId(placeParam);
  const focused=placeParam!==null;
  const incomingQuery = focused ? "" : (params.get("q") || "").slice(0, 100);
  const [query, setQuery] = useState(incomingQuery);
  useEffect(() => { setQuery(incomingQuery); }, [incomingQuery]);
  const activeCategory = focused ? "all" : (params.get("category") || "all").slice(0,60);
  const setActiveCategory = (category:string) => setParams(prev=>{const next=new URLSearchParams(prev);if(category==="all")next.delete("category");else next.set("category",category);return next;},{replace:true});


  // Fetch all active businesses
  const { data: businesses = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["public-directory", city.id, focused, placeId],
    enabled: !focused || !!placeId,
    queryFn: async () => {
      let request = supabase
        .from("business_profiles")
        .select("id,name,category,categories,description,logo_url,website,phone,address,status,is_featured")
        .eq("city_id", city.id)
        .eq("status", "active")
        .or("is_hidden.is.null,is_hidden.eq.false")
        .is("merged_into_id", null)
        .order("name");
      if(placeId)request=request.eq("id",placeId);
      const { data: businessData, error: businessError }=await request;

      if (businessError) throw businessError;

      // Fetch active sponsors to badge them
      const today = new Date().toISOString().split("T")[0];
      const { data: sponsorData } = await supabase
        .from("ad_placements")
        .select("business_id, id")
        .eq("city_id",city.id)
        .eq("status", "active")
        .lte("start_date", today)
        .gte("end_date", today);

      const sponsorMap = new Map(sponsorData?.map((s) => [s.business_id, s.id]) || []);

      return (businessData as Business[]).map((business) => ({
        ...business,
        is_sponsor: sponsorMap.has(business.id),
        placementId: sponsorMap.get(business.id),
      })) as BusinessWithSponsor[];
    },
    staleTime: 60000, // 1 minute
  });

  // Get unique categories
  const categories = Array.from(new Set(businesses.map((b) => b.category).filter(Boolean))).sort();
  if(activeCategory==="dining"&&!categories.includes("dining"))categories.unshift("dining");

  // Filter businesses
  const filteredBusinesses = businesses.filter(b =>
    (activeCategory === "all" || (activeCategory==="dining"?isDiningPlace(b):b.category === activeCategory)) &&
    placeSearchScore(query,b)>=0
  );

  // Sort: sponsors first, then featured, then alphabetical
  const sortedBusinesses = [...filteredBusinesses].filter(b=>!focused || b.id===placeId).sort((a, b) => {
    if(query.trim())return placeSearchScore(query,b)-placeSearchScore(query,a)||a.name.localeCompare(b.name);
    if (a.is_sponsor !== b.is_sponsor) return a.is_sponsor ? -1 : 1;
    if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  // Derived stats
  const totalBusinesses = sortedBusinesses.length;
  const sponsorCount = sortedBusinesses.filter((b) => b.is_sponsor).length;

  return (
    <PageShell
      title="Lake Geneva Business Directory – Lake Geneva Brief"
      description="Independent shops, services, and local businesses in Lake Geneva."
    >
      <PageMeta
        title={`${city.city_name} Business Directory – Local Shops & Services`}
        description={`Find independent shops, restaurants, and services in and around ${city.city_name}.`}
        path="/directory"
        noindex={focused || !!incomingQuery || activeCategory !== "all"}
        keywords={[
          ...LG_CORE_KEYWORDS,
          ...LG_GEO_KEYWORDS,
          "Lake Geneva businesses",
          "Lake Geneva shops",
          "Lake Geneva services",
          "downtown Lake Geneva",
          "shops in Lake Geneva",
          "Lake Geneva business directory",
        ]}
      />
      {/* Header */}
      <header className="mb-8 space-y-3">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {city.city_name} · Local guide
          </p>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                {focused ? "A local place" : "Find local businesses"}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {focused ? "From our local directory. Check directly with the business for current information." : "Explore shops, restaurants and services in "+city.city_name+"."}
              </p>
            </div>
          </div>
        </header>

        <Link to="/?section=explore#local-favorites" className="mb-2 inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent hover:underline">My favorite places →</Link>
        {focused && <Link to="/directory" className="mb-4 inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent hover:underline">← Browse all local places</Link>}
        {/* Filters */}
        {!focused&&<section className="mb-6 space-y-4 rounded-lg border border-slate-200 bg-white p-4">
          <label className="block"><span className="sr-only">Search local businesses</span><span className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 focus-within:ring-2 focus-within:ring-slate-200"><Search className="h-5 w-5 shrink-0 text-slate-500" /><input type="search" aria-label="Search local businesses" maxLength={100} value={query} onChange={e => setQuery(e.target.value)} placeholder="Business name, category or location" className="min-h-12 min-w-0 flex-1 bg-transparent text-base outline-none" /></span></label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Category pills */}
            <div className="flex flex-wrap gap-2">
              {['all', ...categories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat!)}
                  aria-pressed={activeCategory === cat}
                  className={`min-h-10 rounded-full px-3 py-1.5 text-sm font-medium border transition-colors ${
                    activeCategory === cat
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-500 hover:text-blue-700'
                  }`}
                >
                  {cat === "all" ? "All businesses" : cat === "dining" ? "Food & drink" : cat?.replace(/[_-]/g," ")}
                </button>
              ))}
            </div>

            {/* Count */}
            {!isLoading && !isError && <p className="text-xs text-slate-500">
              Showing {sortedBusinesses.length}{' '}
              {sortedBusinesses.length === 1 ? 'business' : 'businesses'}
            </p>}
          </div>
        </section>}

        {/* Loading / Empty */}
        {isLoading && (
          <div className="rounded-xs border border-slate-100 bg-white p-6 text-sm text-slate-500 shadow-xs">
            Loading directory...
          </div>
        )}

        {isError && <div role="status" className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-600">Could not load local businesses. <button type="button" className="min-h-11 font-semibold underline" onClick={() => void refetch()}>Try again</button></div>}
        {!isLoading && !isError && sortedBusinesses.length === 0 && (
          <div className="rounded-xs border border-dashed border-slate-200 bg-white/60 p-6 text-sm text-slate-500 shadow-xs">
            <p>{focused?"This listing is unavailable or no longer published in this edition.":"No matching businesses. Try a different search or clear your filters."}</p>
            {focused?<Link to="/directory" className="mt-2 inline-flex min-h-11 items-center font-semibold text-brief-accent underline">Find another local place</Link>:<button type="button" className="mt-2 min-h-11 font-semibold text-blue-700 underline" onClick={() => { setQuery(""); setActiveCategory("all"); }}>Clear filters</button>}
            <p className="mt-2">Missing a local business? <Link to={city.id==="default"?"/submit?kind=tip&topic=directory":"/submit?kind=tip"} className="font-semibold text-blue-700 underline">Tell us about it.</Link></p>
          </div>
        )}

        {/* Business grid */}
        {!isLoading && !isError && sortedBusinesses.length > 0 && (
          <section className={focused?"mx-auto max-w-xl":"grid gap-4 md:grid-cols-2"}>
            {sortedBusinesses.map((business) => {
              const isSponsor = !!business.is_sponsor;
              return (
                <article
                  key={business.id}
                  className={`group relative flex flex-col rounded-xs border bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md ${
                    isSponsor
                      ? 'border-amber-200 ring-1 ring-amber-100/60'
                      : 'border-slate-100'
                  }`}
                >
                  {/* Sponsor badge */}
                  {isSponsor && (
                    <div className="absolute right-4 top-4 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800">
                      Sponsor
                    </div>
                  )}

                  <div className="flex gap-4">
                    {/* Logo */}
                    {business.logo_url && (
                      <div className="mt-1 h-12 w-12 flex-shrink-0 overflow-hidden rounded-xs bg-slate-100">
                        <img
                          src={business.logo_url}
                          alt={`${business.name} logo`}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    )}

                    {/* Main info */}
                    <div className="flex-1 space-y-1">
                      <h2 className="text-base font-semibold leading-snug text-slate-900">
                        {business.name}
                      </h2>
                      {business.category && (
                        <p className="text-[11px] uppercase tracking-wide text-slate-500">
                          {business.category}
                        </p>
                      )}
                      {placeTypeLabels(business.categories).length>0 && <p className="text-xs text-brief-accent">Listed types: {placeTypeLabels(business.categories).join(" · ")}</p>}
                      {business.description && (
                        <p className="line-clamp-3 text-sm leading-relaxed text-slate-600">
                          {business.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Contact / actions */}
                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    {focused&&<p>Directory information may change. Confirm hours, services and availability directly with the business.</p>}
                    {focused&&city.id==="default"&&<Link to="/submit?kind=tip&topic=directory" className="inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent underline">Suggest a listing correction</Link>}
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {business.address && (
                        <span className="flex items-center gap-1">
                          <span className="text-slate-500">📍</span>
                          {business.address}
                        </span>
                      )}
                      {business.phone && (
                        <a
                          href={`tel:${business.phone}`}
                          className="flex items-center gap-1 hover:text-blue-700"
                        >
                          <span className="text-slate-500">📞</span>
                          {business.phone}
                        </a>
                      )}

                    </div>

                    <div className="flex flex-wrap gap-2"><FavoritePlaceButton cityId={city.id} id={business.id} name={business.name}/><ShareLocalRecord kind="place" id={business.id} title={business.name}/></div>
                    {business.website && (
                      <div>
                        <a
                          href={
                            business.is_sponsor
                              ? `https://mzumvkrpnxhkvhdyzgqa.supabase.co/functions/v1/track-click?url=${encodeURIComponent(business.website)}&source=directory&bid=${business.id}&pid=${business.placementId}`
                              : business.website
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-blue-500 hover:text-blue-700"
                        >
                          Visit website
                        </a>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {focused&&sortedBusinesses.length===1&&<PublicBusinessStories businessId={sortedBusinesses[0]!.id}/>}
        <section aria-label="Advertise in the directory" className="mt-6 rounded-lg border border-[#ded9cb] bg-[#fffdf8] p-4"><h2 className="font-display text-lg font-bold text-brief-ink">Want more visibility for your business?</h2><p className="mt-1 text-sm text-slate-600">Ask about clearly labeled advertising, website design and marketing. Free directory suggestions and community stories remain separate.</p><Link to="/advertise" className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent underline">For businesses →</Link></section>
        {/* CTA */}
        <section className="mt-10 rounded-xs border border-slate-100 bg-white/80 px-5 py-4 text-sm text-slate-700 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-medium text-slate-900">
                Want your business listed here?
              </p>
              <p className="text-xs text-slate-500">
                Send us your business details or a local update for editorial review. Participation is free.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/submit?kind=tip&topic=business')}
              className="inline-flex min-h-11 items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
            >
              Share a business update
            </button>
          </div>
        </section>
      </PageShell>
    );
};

export default PublicDirectory;
