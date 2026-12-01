import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/lib/router-compat";
import { useCityConfig } from "@/hooks/useCityConfig";
import { subscribeBrief, normalizedEmail } from "@/lib/subscribeBrief";
import BriefBotCheck,{briefSiteKey} from "@/components/BriefBotCheck";

export default function BriefSubscribeForm({ placement, inverse=false, onAccepted }: {
  placement:string; inverse?:boolean; onAccepted?:()=>void;
}) {
  const {id:cityId}=useCityConfig();
  const [email,setEmail]=useState("");
  const [busy,setBusy]=useState(false);
  const [hydrated,setHydrated]=useState(false);
  useEffect(()=>setHydrated(true),[]);
  const [accepted,setAccepted]=useState(false);
  const [error,setError]=useState("");
  const [checking,setChecking]=useState(false);
  const [challenge,setChallenge]=useState("");
  const [challengeVersion,setChallengeVersion]=useState(0);
  if(cityId!=="default")return null;
  if(!briefSiteKey)return <p className="text-sm" role="status">Email signup is temporarily unavailable. Please check back.</p>;
  if(accepted)return (
    <div role="status" className={`space-y-1 text-sm ${inverse?"text-white":"text-slate-800"}`}>
      <p className="font-semibold">Thanks for your request.</p>
      <p>If eligible, check your inbox for a confirmation email. Your subscription starts only after you confirm. Previously unsubscribed? Contact the Brief.</p>
    </div>
  );
  const handle=async(e:React.FormEvent)=>{
    e.preventDefault(); if(busy||!hydrated)return;
    if(!normalizedEmail(email)){setError("Enter a valid email address.");return;}
    if(!checking){setChecking(true);return;}
    if(!challenge){setError("Complete the verification first.");return;}
    setBusy(true);setError("");
    try {await subscribeBrief(email,placement,cityId,challenge);setAccepted(true);setEmail("");onAccepted?.();}
    catch(err){setError(err instanceof Error?err.message:"Please try again.");}
    finally{setBusy(false);setChallenge("");setChallengeVersion(n=>n+1);}
  };
  return (
    <form onSubmit={handle} data-ready={hydrated?"true":"false"} className="w-full space-y-2">
      <div className="flex gap-2">
        <Input type="email" name="email" aria-label="Your email address" autoComplete="email" inputMode="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"
          className="min-w-0 flex-1 min-h-11 bg-white text-slate-900" disabled={busy||!hydrated}/>
        <Button type="submit" disabled={busy||!hydrated||(checking&&!challenge)} className={`min-h-11 shrink-0 px-4 ${inverse?"bg-white text-blue-800 hover:bg-blue-50":""}`}>{busy?"Joining…":"Subscribe free"}</Button>
      </div>
      <p className={`text-xs leading-relaxed ${inverse?"text-blue-50":"text-slate-600"}`}>Weekly local news and weekend plans. Confirm by email. Unsubscribe anytime. <Link to="/privacy" className="underline underline-offset-2">Privacy</Link></p>
      {error&&<p role="alert" className={`text-sm ${inverse?"text-white":"text-red-700"}`}>{error}</p>}
      {checking&&<BriefBotCheck key={challengeVersion} onToken={setChallenge}/>}
    </form>
  );
}
