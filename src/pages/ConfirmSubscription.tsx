import {useEffect,useRef,useState} from "react";
import PageShell from "@/components/PageShell";
import {Button} from "@/components/ui/button";
import {confirmBrief,acceptedSignup} from "@/lib/subscribeBrief";

export default function ConfirmSubscription(){
 const proof=useRef("");
 const [state,setState]=useState<"loading"|"ready"|"busy"|"confirmed"|"invalid"|"error">("loading");
 useEffect(()=>{
   const token=new URLSearchParams(window.location.hash.slice(1)).get("token")||"";
   if(/^[a-f0-9]{64}$/.test(token)){proof.current=token;window.history.replaceState(window.history.state,"",window.location.pathname);setState("ready");}
   else if(!proof.current)setState("invalid");
 },[]);
 async function confirm(){
   if(!proof.current||state==="busy")return;
   setState("busy");
   try{
     const ok=await confirmBrief(proof.current);
     proof.current="";
     if(ok){acceptedSignup();setState("confirmed");}else setState("invalid");
   }catch{setState("error");}
 }
 return <PageShell><section className="mx-auto max-w-lg py-12 space-y-4 text-slate-800">
  <p className="text-xs uppercase tracking-widest text-slate-500">Lake Geneva Brief · Weekly edition</p>
  <h1 className="font-display text-3xl font-semibold">{state==="confirmed"?"You're subscribed":"Confirm your subscription"}</h1>
  {state==="loading"?<p>Checking the confirmation link…</p>:state==="confirmed"?<p role="status">Your email is confirmed. You're signed up for future weekly editions. You can unsubscribe at any time.</p>:state==="invalid"?<p role="status">This link is invalid, expired or has already been used. If you previously confirmed, no further action is needed. Otherwise request a new link after 24 hours.</p>:<>
    <p>Confirm that you want the free weekly Lake Geneva Brief, with local stories and weekend plans. Nothing is activated until you choose to confirm.</p>
    {state==="error"&&<p role="alert">Unable to confirm right now. Please retry.</p>}
    <Button disabled={state==="busy"} onClick={()=>void confirm()}>{state==="busy"?"Confirming…":"Confirm subscription"}</Button>
  </>}
  <p><a href="/" className="underline text-blue-800">Return to Lake Geneva Brief</a></p>
 </section></PageShell>;
}
