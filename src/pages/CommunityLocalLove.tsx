import { useCityConfig } from "@/hooks/useCityConfig";
import { useQuery } from "@tanstack/react-query";
import { Link,useSearchParams } from "@/lib/router-compat";
import PageShell from "@/components/PageShell";
import FeatureShareKit from "@/components/FeatureShareKit";
import { publicRecordId,localRecordPath } from "@/lib/localSharing";
import ShareLocalRecord from "@/components/ShareLocalRecord";
import { supabase } from "@/integrations/supabase/client";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { PageMeta } from "@/components/PageMeta";

type Entry = {
  id: string;
  category: "people" | "places" | "moments" | null;
  body: string;
  subject_name: string | null;
  submitter_name: string | null;
  submitter_town: string | null;
  created_at: string;
};

const FILTERS = [
  { value: "all", label: "All" },
  { value: "people", label: "People" },
  { value: "places", label: "Places" },
  { value: "moments", label: "Moments" },
] as const;

export default function CommunityLocalLove() {
  const [filter, setFilter] = useState<string>("all");
  const city=useCityConfig(),cityId=city.id;
  const [params]=useSearchParams();
  const noteParam=params.get("note"),noteId=publicRecordId(noteParam),focused=noteParam!==null;

  const { data = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["local-love", cityId, filter,focused,noteId],
    enabled: !focused || !!noteId,
    queryFn: async () => {
      let q = supabase
        .from("community_submissions")
        .select("id, category, body, subject_name, submitter_name, submitter_town, created_at")
        .eq("city_id",cityId)
        .eq("kind", "local_love")
        .in("status", ["approved", "published"])
        .order("created_at", { ascending: false })
        .limit(120);
      if(noteId)q=q.eq("id",noteId);
      else if (filter !== "all") q = q.eq("category", filter);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as Entry[];
    },
  });

  return (
    <PageShell>
      <PageMeta
        title={"Local Love — Neighborly Shout-outs | "+city.site_name}
        description={"Short shout-outs from "+city.city_name+" neighbors — the people, places, and small moments locals want to thank. Reviewed by The Brief editors."}
        path="/community/local-love" noindex={focused}
      />
      <div className="mx-auto max-w-4xl">
        {focused&&<Link to="/community/local-love" className="mb-4 inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent hover:underline">← All neighbor notes</Link>}
        <header className="mb-6 flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="font-display text-3xl text-slate-900 tracking-tight flex items-center gap-2">
              <Heart className="h-7 w-7 text-rose-500" /> Local Love
            </h1>
            <p className="text-slate-600 mt-2 text-sm max-w-2xl leading-relaxed">
              Short shout-outs from neighbors — people, places, and moments worth thanking.
              Every note is reviewed before it lands here. To kick things off, the first
              batch is signed <em>The Brief Editors</em>; the rest will be yours.
            </p>
          </div>
          <Link to="/submit?kind=local_love">
            <Button className="bg-rose-600 hover:bg-rose-700">Add yours</Button>
          </Link>
        </header>

        {!focused&&<div className="flex gap-2 mb-5 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button" aria-pressed={filter===f.value} onClick={() => setFilter(f.value)}
              className={`min-h-11 px-3 py-1.5 rounded-full text-sm border transition-colors ${
                filter === f.value
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-300 hover:border-slate-400"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>}

        {isLoading ? (
          <p className="text-slate-500 text-sm">Loading…</p>
        ) : isError ? (
          <div role="status" className="rounded-md border border-slate-200 bg-white p-6">
            <p className="text-slate-700">We couldn't load these stories right now.</p>
            <button type="button" className="mt-2 min-h-10 text-sm underline" onClick={()=>void refetch()}>Try again</button>
          </div>
        ) : data.filter(e=>!focused||e.id===noteId).length === 0 ? (
          <div className="rounded-md border border-slate-200 bg-white p-8 text-center">
            <p className="text-slate-700">{focused?"This note is unavailable or no longer published.":"Nothing here yet."}</p>
            <p className="text-slate-500 text-sm mt-1">{focused?"Read more approved notes or share something of your own.":"Be the first to thank a neighbor."}</p>
            <Link to="/submit?kind=local_love" className="inline-block mt-4">
              <Button className="bg-rose-600 hover:bg-rose-700">Send some love</Button>
            </Link>
          </div>
        ) : (
          <div className={focused?"mx-auto max-w-xl":"grid sm:grid-cols-2 gap-3"}>
            {data.filter(e=>!focused||e.id===noteId).map((e) => (
              <article
                key={e.id}
                className="rounded-md border border-slate-200 bg-white p-4 shadow-xs"
              >
                {e.category && (
                  <span className="inline-block text-[10px] font-mono uppercase tracking-wider text-rose-700 bg-rose-50 px-2 py-0.5 rounded-sm">
                    {e.category}
                  </span>
                )}
                {e.subject_name && (
                  <p className="text-sm font-semibold text-slate-900 mt-2">{e.subject_name}</p>
                )}
                <p className="text-sm text-slate-700 mt-1 leading-relaxed">{e.body}</p>
                <p className="text-[11px] text-slate-500 mt-3">
                  — {e.submitter_name || "A neighbor"}
                  {e.submitter_town ? `, ${e.submitter_town}` : ""}
                </p>
                <div className="mt-3"><ShareLocalRecord kind="note" id={e.id} title={e.subject_name||"A little local love"}/></div>
                {focused&&<FeatureShareKit key={e.id} subject={e.subject_name||"A little local love"} headline="A neighborly shout-out" section="Local Love" path={localRecordPath("note",e.id)}/>}
              </article>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}