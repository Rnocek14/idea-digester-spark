import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.84.0";
import { publishFacebookCalendar,type FacebookResult } from "../_shared/facebookPage.ts";
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
serve(async(req)=>{
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!key)return reply({error:"Server not configured"},503);
 const db=createClient(url,key);
 try{
   // Dedicated scheduler credential only, or exact trusted service key.
   // Never accept public anon or arbitrary user JWT.
   const secret=req.headers.get("X-Brief-Facebook-Worker")||"";
   if(req.headers.get("Authorization")!=="Bearer "+key){
     if(!/^[a-f0-9]{64}$/.test(secret))return reply({error:"Unauthorized"},401);
     const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(secret));
     const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
     const checked=await db.rpc("brief_facebook_verify_worker",{candidate_sha256:hash});
     if(checked.error||checked.data!==true)return reply({error:"Unauthorized"},401);
   }
   const {data:claim,error}=await db.rpc("brief_facebook_claim");
   if(error)return reply({error:"Delivery queue unavailable"},503);
   if(!claim)return reply({status:"idle",processed:0});
   const args={p_attempt_id:claim.attempt_id,p_claim_token:claim.claim_token};
   let result:FacebookResult;
   const payload=await db.rpc("brief_facebook_payload",args);
   if(payload.error||!payload.data)result={status:"blocked",code:"delivery_gate_closed"};
   else result=await publishFacebookCalendar(payload.data);
   const final=await db.rpc("brief_facebook_finish",{...args,p_status:result.status,p_code:result.code,p_provider_id:result.providerId||null});
   if(final.error||final.data!==true)return reply({status:"uncertain",error:"Result not recorded; reconcile before any retry"},503);
   return reply({status:result.status,processed:1,code:result.code});
 }catch{return reply({status:"uncertain",error:"Worker interrupted; unresolved claims are held"},500);}
});
