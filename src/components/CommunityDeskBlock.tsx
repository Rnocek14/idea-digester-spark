import { useCityConfig } from "@/hooks/useCityConfig";
import { briefDate } from "@/lib/briefEditorial";
import KnowTheLake from "@/components/KnowTheLake";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { Heart, Mic, PenSquare } from "lucide-react";

type Love = {
  id: string;
  body: string;
  subject_name: string | null;
  submitter_name: string | null;
  category: string | null;
};
type Voice = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  category: string;
  community_authors: { display_name: string } | null;
};
export default function CommunityDeskBlock() {
  const { id: cityId } = useCityConfig();
  const date = briefDate(cityId);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["community-desk-block", cityId, date],
    queryFn: async () => {
      const [loves, voices] = await Promise.all([
        supabase.from("community_submissions")
          .select("id, body, subject_name, submitter_name, category")
          .eq("city_id",cityId).eq("kind","local_love")
          .in("status",["approved","published"]).order("created_at",{ascending:false}).order("id").limit(50),
        supabase.from("community_posts")
          .select("id, slug, title, excerpt, category, community_authors!author_id(display_name)")
          .eq("city_id",cityId).eq("status","published").neq("category","throwback")
          .order("published_at",{ascending:false}).order("id").limit(30),
      ]);
      if(loves.error || voices.error) throw loves.error || voices.error;
      const loveList=(loves.data || []) as Love[];
      const voiceList=(voices.data || []) as unknown as Voice[];
      const index=Math.floor(Date.parse(date+"T00:00:00Z")/86400000);
      return {
        love: loveList.length ? loveList[index % loveList.length] : null,
        voice: voiceList.length ? voiceList[(index+1) % voiceList.length] : null,
      };
    },
    staleTime: 5*60*1000, retry:1,
  });
  const love=data?.love,voice=data?.voice;
  const placeholder=isPending?"Checking the Community Desk…":isError?"This section is temporarily unavailable.":"Be the first to share a note.";
  return (
    <section className="mb-8 rounded-md border border-slate-200 bg-white overflow-hidden">
      <header className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b border-slate-200">
        <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-slate-800">
          Community Desk
        </h2>
        <Link
          to="/submit"
          className="text-[11px] font-mono uppercase tracking-wider text-slate-600 hover:text-slate-900"
        >
          Share something →
        </Link>
      </header>

      {isError && <div role="status" className="flex items-center justify-between gap-2 px-4 py-2 text-xs text-slate-600"><span>We couldn't load community stories.</span><button type="button" onClick={()=>void refetch()} className="min-h-9 underline">Try again</button></div>}
      <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        {/* Local Love */}
        <Link
          to="/community/local-love"
          className="block p-4 hover:bg-rose-50/40 transition-colors group"
        >
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-rose-700">
            <Heart className="h-3 w-3" /> Local Love
          </div>
          {love ? (
            <>
              {love.subject_name && (
                <p className="text-sm font-semibold text-slate-900 mt-2 leading-snug">
                  {love.subject_name}
                </p>
              )}
              <p className="text-sm text-slate-700 mt-1 leading-relaxed line-clamp-3">
                {love.body}
              </p>
              <p className="text-[11px] text-slate-500 mt-2">
                — {love.submitter_name || "A neighbor"}
              </p>
            </>
          ) : (
            <p className="text-sm text-slate-500 mt-2">
              {isPending || isError ? placeholder : "Thank a neighbor, celebrate a local place, or share a moment."}
            </p>
          )}
        </Link>

        {/* Voice */}
        <Link
          to="/community/voices"
          className="block p-4 hover:bg-slate-50 transition-colors group"
        >
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-700">
            <Mic className="h-3 w-3" /> Community Voice
          </div>
          {voice ? (
            <>
              <p className="font-display text-base text-slate-900 mt-2 leading-snug group-hover:underline decoration-slate-400 underline-offset-2">
                {voice.title}
              </p>
              {voice.excerpt && (
                <p className="text-sm text-slate-700 mt-1 leading-relaxed line-clamp-2">
                  {voice.excerpt}
                </p>
              )}
              <p className="text-[11px] text-slate-500 mt-2">
                — {voice.community_authors?.display_name || "The Brief Editors"}
              </p>
            </>
          ) : (
            <p className="text-sm text-slate-500 mt-2">
              {isPending || isError ? placeholder : "Have a story or a memory worth sharing? Pitch us."}
            </p>
          )}
        </Link>
      </div>

      <KnowTheLake cityId={cityId} />
      <div className="px-4 py-3 bg-stone-50 border-t border-slate-200 flex items-center justify-between gap-3 flex-wrap">
        <div><p className="text-sm font-medium text-slate-900">This is your town, too.</p><p className="text-xs text-slate-600">Reader notes are reviewed before publication.</p></div>
        <Link to="/submit?kind=local_love" className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900 hover:bg-slate-50">
          <PenSquare className="h-3.5 w-3.5" /> Send some love
        </Link>
      </div>
    </section>
  );
}