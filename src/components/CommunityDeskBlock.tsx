import { useCityConfig } from "@/hooks/useCityConfig";
import { briefDate } from "@/lib/briefEditorial";
import KnowTheLake from "@/components/KnowTheLake";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { Heart, Mic, PenSquare, Store, ArrowRight } from "lucide-react";
import { localRecordPath } from "@/lib/localSharing";
import ShareLocalRecord from "@/components/ShareLocalRecord";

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
export default function CommunityDeskBlock({ compact = false }: { compact?: boolean }) {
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
          .eq("city_id",cityId).eq("status","published").neq("category","throwback").not("slug","like","notice-%")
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
  const placeholder=isPending?"Checking for community stories…":isError?"This section is temporarily unavailable.":"Be the first to share a note.";
  if (compact) {
    return <section aria-label="A note from our neighbors" className="mb-6 rounded-xl border border-[#ded9cb] bg-[#fffdf8] p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div><p className="text-xs font-semibold text-[#9b5948]">A little local love</p><h2 className="mt-1 font-display text-xl font-bold text-brief-ink">A note from our neighbors</h2></div>
        <Heart className="h-5 w-5 text-[#9b5948]" aria-hidden="true"/>
      </div>
      {love ? <div className="border-l-2 border-[#bd8c77] pl-3">
        {love.subject_name && <p className="font-display text-lg font-semibold text-brief-ink">{love.subject_name}</p>}
        <p className="mt-1 line-clamp-3 font-serif text-[15px] leading-relaxed text-[#505a52]">{love.body}</p>
        <p className="mt-2 text-xs text-[#59655b]">— {love.submitter_name || "A neighbor"}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2"><Link to={localRecordPath("note",love.id)} className="inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent hover:underline">Read the note →</Link><ShareLocalRecord kind="note" id={love.id} title={love.subject_name||"A little local love"}/></div>
      </div> : voice ? <div>
        <p className="font-display text-lg font-semibold text-brief-ink">{voice.title}</p>
        {voice.excerpt && <p className="mt-1 line-clamp-3 font-serif text-[15px] leading-relaxed text-[#505a52]">{voice.excerpt}</p>}
        <p className="mt-2 text-xs text-[#59655b]">— {voice.community_authors?.display_name || "The Brief Editors"}</p>
      </div> : <p className="text-sm leading-relaxed text-[#505a52]">{isPending ? "Checking for notes from our neighbors…" : isError ? "Community notes are temporarily unavailable." : "Thank a neighbor, celebrate a local place or share a good memory. Your story belongs here."}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-x-5 border-t border-[#e3ded2] pt-1">
        <Link to="/?section=explore#community" className="inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent hover:underline">Read the community notebook →</Link>
        <Link to="/submit?kind=local_love" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#9b5948] hover:underline">Send a little local love</Link>
      </div>
    </section>;
  }
  return (
    <section className="mb-6 overflow-hidden rounded-xl border border-[#ded9cb] bg-[#fffdf8]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e3ded2] bg-[#f3efe5] px-4 py-3 sm:px-5">
        <div><p className="text-xs font-semibold text-[#68736a]">From our neighbors</p><h2 className="mt-1 font-display text-xl font-bold text-brief-ink">The community notebook</h2></div>
        <Link
          to="/submit"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent hover:underline"
        >
          Share something →
        </Link>
      </header>

      {isError && <div role="status" className="flex items-center justify-between gap-2 px-4 py-2 text-xs text-slate-600"><span>We couldn't load community stories.</span><button type="button" onClick={()=>void refetch()} className="min-h-9 underline">Try again</button></div>}
      <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#e3ded2]">
        {/* Local Love */}
        <Link
          to={love?localRecordPath("note",love.id):"/community/local-love"}
          className="block p-4 sm:p-5 hover:bg-[#f8f3e9] transition-colors group"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9b5948]">
            <Heart className="h-4 w-4" /> A little local love
          </div>
          {love ? (
            <>
              {love.subject_name && (
                <p className="font-display text-lg font-semibold text-brief-ink mt-2 leading-snug">
                  {love.subject_name}
                </p>
              )}
              <p className="font-serif text-[15px] text-[#505a52] mt-1 leading-relaxed line-clamp-3">
                {love.body}
              </p>
              <p className="text-xs text-slate-600 mt-2">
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
          className="block p-4 sm:p-5 hover:bg-[#f4f5ed] transition-colors group"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-brief-secondary">
            <Mic className="h-4 w-4" /> Around the neighborhood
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
      <div className="border-t border-[#e3ded2] px-4 py-4 sm:px-5"><div className="flex items-start gap-3"><Store className="mt-1 h-5 w-5 shrink-0 text-brief-secondary" aria-hidden="true"/><div className="min-w-0 flex-1"><h3 className="font-display text-lg font-semibold text-brief-ink">From Main Street</h3><p className="mt-1 text-sm leading-relaxed text-[#505a52]">Discover the shops, restaurants and people behind our local businesses.</p><div className="mt-2 flex flex-wrap gap-x-4"><Link to="/directory" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brief-accent hover:underline">Find local businesses <ArrowRight className="h-3.5 w-3.5"/></Link><Link to="/submit?kind=tip&topic=business" className="inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent hover:underline">Share a business update</Link></div></div></div></div>
      <div className="px-4 py-3 bg-[#f3efe5] border-t border-[#e3ded2] flex items-center justify-between gap-3 flex-wrap">
        <div><p className="text-sm font-medium text-slate-900">Good things happen close to home.</p><p className="text-xs text-slate-600">Reader notes are reviewed before publication.</p></div>
        <Link to="/submit?kind=local_love" className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900 hover:bg-slate-50">
          <PenSquare className="h-3.5 w-3.5" /> Send some love
        </Link>
      </div>
    </section>
  );
}