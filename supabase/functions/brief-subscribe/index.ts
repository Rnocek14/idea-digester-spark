import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.84.0";

const origins=new Set(["https://lakegenevabrief.com","https://www.lakegenevabrief.com"]);
const tokenPattern=/^[a-f0-9]{64}$/;
const hex=(v:Uint8Array)=>Array.from(v,b=>b.toString(16).padStart(2,"0")).join("");
async function hash(s:string){return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))));}
function normalizedEmail(s:unknown){if(typeof s!=="string")return null;const e=s.trim().toLowerCase();return e.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)?e:null;}
function source(s:unknown){return typeof s==="string"&&/^(campaign:)?[a-z0-9][a-z0-9-]{0,47}$/.test(s)?s:"direct";}
function referral(s:unknown){return typeof s==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(s)?s:null;}
serve(async(req)=>{
 const origin=req.headers.get("Origin")||"";
 const headers={"Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin",
  ...(origins.has(origin)?{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST,OPTIONS","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type"}:{})};
 const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(!origins.has(origin))return reply({error:"Not available from this origin"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 try{
  if(!req.headers.get("Content-Type")?.toLowerCase().startsWith("application/json"))return reply({error:"JSON required"},415);
  if(Number(req.headers.get("Content-Length")||0)>8192)return reply({error:"Request too large"},413);
  const raw=await req.text();if(raw.length>8192)return reply({error:"Request too large"},413);
  let body;try{body=JSON.parse(raw)}catch{return reply({error:"Invalid request"},400);}
  if(body?.city_id!=="default")return reply({error:"Subscriptions are not open for this edition"},400);
  const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!key)return reply({error:"Service unavailable"},503);
  const db=createClient(url,key);
  if(body.action==="confirm"){
    if(typeof body.token!=="string"||!tokenPattern.test(body.token))return reply({error:"Invalid confirmation link"},400);
    const r=await db.rpc("brief_signup_confirm",{p_city_id:"default",p_token_hash:await hash(body.token)});
    if(r.error)return reply({error:"Confirmation unavailable"},503);
    return reply({confirmed:r.data===true});
  }
  if(body.action!=="request")return reply({error:"Unknown action"},400);
  const email=normalizedEmail(body.email);
  if(!email||typeof body.challenge!=="string"||!body.challenge||body.challenge.length>2048||body.consent!=="weekly-v1")return reply({error:"Email and verification required"},400);
  const captchaSecret=Deno.env.get("BRIEF_TURNSTILE_SECRET"),mailKey=Deno.env.get("RESEND_API_KEY"),from=Deno.env.get("BRIEF_SIGNUP_FROM");
  if(!captchaSecret||!mailKey||!from||!/^[^\r\n]{3,200}$/.test(from))return reply({error:"Signup service not configured"},503);
  // No raw IP collection. Siteverify success, hostname and action are
  // mandatory. A durable digest also prevents a concurrent replay.
  let verification;
  try{
   const result=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({secret:captchaSecret,response:body.challenge}),signal:AbortSignal.timeout(8000),redirect:"error"});
   if(!result.ok)return reply({error:"Verification unavailable"},503);
   verification=await result.json();
  }catch{return reply({error:"Verification unavailable"},503);}
  if(verification?.success!==true||verification.hostname!==new URL(origin).hostname||verification.action!=="brief_signup")return reply({error:"Verification expired or invalid"},400);
  const token=hex(crypto.getRandomValues(new Uint8Array(32)));
  const claim=await db.rpc("brief_signup_claim",{p_city_id:"default",p_email:email,p_source:source(body.source),p_referral:referral(body.referral),p_token_hash:await hash(token),p_challenge_hash:await hash(body.challenge)});
  if(claim.error||!claim.data)return reply({error:"Signup unavailable"},503);
  if(claim.data.outcome==="paused")return reply({error:"Signup is paused"},503);
  if(claim.data.outcome==="limited")return reply({error:"Signup capacity reached; try again later"},429);
  if(claim.data.outcome==="suppressed")return reply({accepted:true},202);
  if(claim.data.outcome!=="reserved"||typeof claim.data.request_id!=="string")return reply({error:"Signup unavailable"},503);
  const id=claim.data.request_id;
  // Put the proof in a fragment, not the query string; scanners fetching the
  // page never confirm, and the website requires an explicit second action.
  const link="https://lakegenevabrief.com/confirm-subscription#token="+token;
  let state:"accepted"|"failed"|"uncertain"="uncertain",providerId:string|null=null;
  try{
   const result=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+mailKey,"Content-Type":"application/json","Idempotency-Key":"brief-optin/"+id},body:JSON.stringify({
    from,to:[email],subject:"Confirm your Lake Geneva Brief subscription",
    text:"You requested the free weekly Lake Geneva Brief. To confirm your email and receive future editions, open this link and choose Confirm subscription within 24 hours:\n\n"+link+"\n\nIf you did not request this, ignore this message. No subscription has been created."
   }),signal:AbortSignal.timeout(12000),redirect:"error"});
   if(result.ok){const data=await result.json();if(typeof data?.id==="string"&&data.id.length>=1&&data.id.length<=128){state="accepted";providerId=data.id;}}
   else if(result.status<500&&result.status!==408)state="failed";
  }catch{/* Outcome uncertain: never replay the send automatically. */}
  // A valid token proves possession even if the receipt write is lost. The
  // durable claim still prevents repeated sends. Do not return provider details.
  try{await db.rpc("brief_signup_finish",{p_request_id:id,p_state:state,p_provider_id:providerId});}catch{}
  // Same response for a new request or suppressed existing address. A
  // provider failure is visible only in the authorized operations dashboard.
  return reply({accepted:true},202);
 }catch{return reply({error:"Unable to process request safely"},500);}
});
