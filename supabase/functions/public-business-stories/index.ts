import {createClient} from "https://esm.sh/@supabase/supabase-js@2.84.0";
import {corsHeaders} from "../_shared/cors.ts";
import {PUBLIC_STORY_FIELDS,validPublicStoryId,publicStoryCity,projectPublicStory} from "../_shared/publicBusinessStory.ts";
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,"Content-Type":"application/json","Cache-Control":"no-store"}});
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:corsHeaders});
 if(req.method!=="POST")return json({error:"POST required"},405);
 let input:Record<string,unknown>;
 try{input=await req.json();if(!input||typeof input!=="object"||Array.isArray(input))throw Error("invalid body")}catch{return json({error:"Invalid request"},400)}
 const city=publicStoryCity(input.city_id),id=input.id,business=input.business_id;
 if(!city||(id!==undefined&&!validPublicStoryId(id))||(business!==undefined&&!validPublicStoryId(business)))return json({error:"Invalid selection"},400);
 const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
 let q=db.from("business_stories").select(PUBLIC_STORY_FIELDS).eq("city_id",city).eq("status","published").not("approved_at","is",null).not("approved_by","is",null).not("final_body","is",null).lte("published_at",new Date().toISOString()).order("published_at",{ascending:false}).limit(id?1:50);
 if(id)q=q.eq("id",id);
 if(business)q=q.eq("business_id",business);
 const {data,error}=await q;
 if(error)return json({error:"Stories unavailable"},500);
 return json({stories:(data||[]).map(r=>projectPublicStory(r,city)).filter(r=>r!==null)});
});
