import {createClient} from "https://esm.sh/@supabase/supabase-js@2.84.0";
import {requireAdmin} from "../_shared/auth.ts";
import {corsHeaders} from "../_shared/cors.ts";
import {RESTAURANT_CANDIDATES,UNRESOLVED_RESTAURANTS,restaurantCandidate,probeRestaurantCandidate} from "../_shared/restaurantSourceProbe.ts";
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,"Content-Type":"application/json","Cache-Control":"no-store"}});
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:corsHeaders});
 const denied=await requireAdmin(req);if(denied)return denied;
 if(req.method!=="POST")return json({error:"POST required"},405);
 let input:Record<string,unknown>;
 try{input=await req.json();if(!input||typeof input!=="object"||Array.isArray(input))throw Error("invalid body")}catch{return json({error:"Invalid request"},400)}
 if(input.action==="list"){
  const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const {data,error}=await db.from("sources").select("id,name,url,status,last_successful_fetch_at").eq("city_id","default").eq("category","restaurant").order("name").limit(500);
  if(error)return json({error:"Could not read source registry"},500);
  const rows=data||[];
  const candidates=RESTAURANT_CANDIDATES.map(c=>({key:c.key,name:c.name,url:c.url,registered:rows.filter(r=>r.name===c.name)}));
  const unresolved=UNRESOLVED_RESTAURANTS.map(c=>({...c,registered:rows.filter(r=>r.name===c.name)}));
  const unmatched=rows.filter(r=>!RESTAURANT_CANDIDATES.some(c=>c.name===r.name)&&!UNRESOLVED_RESTAURANTS.some(c=>c.name===r.name));
  return json({candidates,unresolved,unmatched});
 }
 if(input.action!=="probe"||"url" in input)return json({error:"Only a reviewed candidate key can be checked"},400);
 const candidate=restaurantCandidate(input.key);
 if(!candidate)return json({error:"Candidate not found"},404);
 return json(await probeRestaurantCandidate(candidate));
});
