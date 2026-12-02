import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.84.0";
import { requireAdmin } from "../_shared/auth.ts";
import { corsHeaders } from "../_shared/cors.ts";

const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,"Content-Type":"application/json","Cache-Control":"no-store"}});
serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:corsHeaders});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 const denied=await requireAdmin(req);if(denied)return denied;
 try{
   const body=await req.json().catch(()=>null);
   if(!body||!["status","plan_due"].includes(body.action))return reply({error:"Unknown action"},400);
   const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
   if(!url||!key)return reply({error:"Growth control is not configured"},503);
   const db=createClient(url,key);
   let run=null;
   if(body.action==="plan_due"){
     // Deliberately no city, date, campaign payload, publish action or
     // caller-provided batch size. Only due, approved markets are planned.
     const result=await db.rpc("brief_growth_plan",{p_limit:50});
     if(result.error)return reply({error:"Growth planner unavailable"},503);
     run=result.data;
   }
   const {data,error}=await db.rpc("brief_growth_status");
   if(error||!data)return reply({error:"Growth database not ready"},503);
   const social=await db.rpc("brief_facebook_status");
   const audience=await db.rpc("brief_signup_status");
   return reply({ok:true,mode:"review_only",status:data,run,facebook:social.error?null:social.data,audience:audience.error?null:audience.data});
 }catch{return reply({error:"Growth control unavailable"},500);}
});
