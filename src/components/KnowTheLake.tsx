import { trackStoryEvent } from "@/lib/trackStoryEvent";
import { useEffect, useState } from "react";
import { Compass, Check, X, Share2 } from "lucide-react";
import { publicShareUrl, shareBrief } from "@/lib/shareBrief";
import { Link } from "@/lib/router-compat";
import { briefDate } from "@/lib/briefEditorial";
import { questionForDate, questionStorageKey, savedAnswer } from "@/lib/lakeQuestions";

function LakeQuestionCard({ date }: { date: string }) {
  const question = questionForDate(date);
  const key = questionStorageKey(date, question.id);
  const [answer,setAnswer] = useState<number|null>(null);
  const [ready,setReady] = useState(false);
  const [shareStatus,setShareStatus]=useState("");
  const handleShare=async()=>{
    const url=publicShareUrl("/",window.location.origin)+"#know-the-lake";
    const result=await shareBrief("Know the Lake · Lake Geneva Brief",url);
    setShareStatus(result==="copied"?"Link copied.":result==="unavailable"?"Copy the page address to share this question.":"");
  };
  useEffect(() => {
    try { setAnswer(savedAnswer(window.localStorage.getItem(key),question)); } catch { /* storage is optional */ }
    setReady(true);
  },[key,question]);
  const choose = (index:number) => {
    if (!ready || answer !== null) return;
    setAnswer(index);
    void trackStoryEvent({pillar:"community",eventType:"homepage_click",entityType:"community_question",slug:question.id,metadata:{question_date:date}});
    try { window.localStorage.setItem(key,String(index)); } catch { /* usable without persistence */ }
  };
  return (
    <div id="know-the-lake" className="border-t border-slate-200 bg-gradient-to-b from-stone-50 to-white p-4 sm:p-5">
      <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.16em] text-slate-600">
        <Compass aria-hidden="true" className="h-4 w-4 text-amber-800" /> Know the Lake <span className="ml-auto text-slate-500">Daily question</span>
      </div>
      <h3 className="mt-2 font-display text-lg leading-snug text-slate-900">{question.prompt}</h3>
      <div className="mt-3 grid gap-2 sm:grid-cols-3" role="group" aria-label="Choose your answer">
        {question.options.map((option,index) => {
          const correct=answer!==null&&index===question.answer;
          const wrong=answer===index&&!correct;
          return (
            <button key={option} type="button" disabled={!ready||answer!==null} onClick={()=>choose(index)} aria-pressed={answer===index}
              className={`flex min-h-11 items-center gap-2 rounded-md border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700 ${correct?"border-emerald-400 bg-emerald-50 text-emerald-900":wrong?"border-amber-400 bg-amber-50 text-amber-900":"border-slate-200 bg-white text-slate-800 enabled:hover:border-slate-500"}`}>
              {correct?<Check aria-hidden="true" className="h-4 w-4 shrink-0"/>:wrong?<X aria-hidden="true" className="h-4 w-4 shrink-0"/>:null}
              <span>{option}</span>
            </button>
          );
        })}
      </div>
      {answer!==null ? (
        <div role="status" className="mt-3 space-y-1.5">
          <p className="text-sm font-semibold text-slate-900">{answer===question.answer?"You know the lake!":`The answer is ${question.options[question.answer]}.`}</p>
          <p className="text-sm leading-relaxed text-slate-700">{question.explanation}</p>
          <Link to={question.guide} className="inline-block text-sm font-medium text-blue-700 hover:underline">{question.guideLabel} →</Link>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">Come back tomorrow for another question.</p>
            <button type="button" onClick={()=>void handleShare()} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-medium text-slate-700"><Share2 className="h-4 w-4"/> Challenge a friend</button>
          </div>
          {shareStatus&&<p role="status" className="text-xs text-slate-600">{shareStatus}</p>}
        </div>
      ):<p className="mt-2 text-xs text-slate-500">A little local knowledge. No account needed.</p>}
    </div>
  );
}
export default function KnowTheLake({ cityId }: { cityId:string }) {
  const [date,setDate] = useState(()=>briefDate(cityId));
  useEffect(()=>{
    const sync=()=>setDate(briefDate(cityId));
    sync(); const interval=window.setInterval(sync,60_000);
    return ()=>window.clearInterval(interval);
  },[cityId]);
  if(cityId!=="default")return null;
  return <LakeQuestionCard key={date} date={date}/>;
}
