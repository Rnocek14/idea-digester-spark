import {useEffect,useRef,useState} from "react";

type WidgetApi={
 render:(element:HTMLElement,options:Record<string,unknown>)=>string;
 remove:(id:string)=>void;
};
type TurnstileWindow=Window&{turnstile?:WidgetApi};
let loader:Promise<WidgetApi>|null=null;
function getWidget():Promise<WidgetApi>{
 const w=window as TurnstileWindow;
 if(w.turnstile)return Promise.resolve(w.turnstile);
 if(loader)return loader;
 loader=new Promise<WidgetApi>((resolve,reject)=>{
   const script=document.createElement("script");
   script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
   script.async=true;script.defer=true;
   const timer=window.setTimeout(()=>fail(),15000);
   function fail(){window.clearTimeout(timer);script.remove();reject(Error("Verification could not load"));}
   script.onload=()=>{window.clearTimeout(timer);if(w.turnstile)resolve(w.turnstile);else fail();};
   script.onerror=fail;
   document.head.appendChild(script);
 }).catch(err=>{loader=null;throw err});
 return loader;
}
export const briefSiteKey=String(import.meta.env['VITE_BRIEF_TURNSTILE_SITE_KEY']||"").trim();
export default function BriefBotCheck({onToken}:{onToken:(token:string)=>void}){
 const root=useRef<HTMLDivElement>(null);
 const [failed,setFailed]=useState(false);
 const [retry,setRetry]=useState(0);
 useEffect(()=>{
   let disposed=false;let widgetId:string|undefined;let api:WidgetApi|undefined;
   onToken("");
   void getWidget().then(w=>{
    if(disposed||!root.current)return;
    api=w;widgetId=w.render(root.current,{
      sitekey:briefSiteKey,action:"brief_signup",size:"flexible",theme:"light",
      callback:(token:string)=>{if(!disposed){setFailed(false);onToken(token);}},
      "expired-callback":()=>{if(!disposed){onToken("");setFailed(true);}},
      "error-callback":()=>{if(!disposed){onToken("");setFailed(true);}return true;},
    });
   }).catch(()=>{if(!disposed){onToken("");setFailed(true);}});
   return()=>{disposed=true;if(widgetId!==undefined)api?.remove(widgetId);};
 },[retry,onToken]);
 return <div className="space-y-1"><div ref={root} className="w-full min-w-0 max-w-full" aria-label="Verify you are human"/>
 {failed&&<button type="button" className="text-xs underline" onClick={()=>{setFailed(false);setRetry(n=>n+1);}}>Reload verification</button>}</div>;
}
