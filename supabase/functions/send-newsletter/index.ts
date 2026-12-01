import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.84.0";
import { Resend } from "https://esm.sh/resend@4.0.0";
import { requireAdmin } from "../_shared/auth.ts";
import { deliveryBlock, localEditionDate, type Edition } from "../_shared/newsletterGate.ts";

const corsHeaders={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...corsHeaders,"Content-Type":"application/json"}});
type Subscriber={id:string;email:string;unsubscribe_token:string;tags?:string[]|null};
serve(async(req)=>{
  if(req.method==="OPTIONS")return new Response(null,{headers:corsHeaders});
  if(req.method!=="POST")return json({success:false,error:"Method not allowed"},405);
  const auth=await requireAdmin(req);if(auth)return auth;
  try{
    const {newsletter_id}=await req.json();
    if(typeof newsletter_id!=="string"||!newsletter_id)return json({success:false,error:"Newsletter ID required"},400);
    const url=Deno.env.get("SUPABASE_URL")!, key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, resendKey=Deno.env.get("RESEND_API_KEY");
    if(!resendKey)return json({success:false,error:"Email provider not configured"},503);
    const db=createClient(url,key);
    const {data:edition,error:readError}=await db.from("newsletters").select("*").eq("id",newsletter_id).maybeSingle();
    if(readError)throw readError;
    if(!edition)return json({success:false,error:"Edition not found"},404);
    const {data:settings,error:settingsError}=await db.from("system_settings").select("value").eq("key","automation").maybeSingle();
    const {data:kill,error:killError}=await db.from("system_settings").select("value").eq("key","newsletter_kill_switch").maybeSingle();
    if(settingsError||killError)throw settingsError||killError;
    if(kill?.value===true||settings?.value?.enabled===false||settings?.value?.newsletter_enabled===false)return json({success:false,status:"blocked",error:"Newsletter sending paused"},409);
    const dailyEnabled=settings?.value?.daily_newsletter_send_enabled===true;
    const reason=deliveryBlock(edition as Edition,localEditionDate(),dailyEnabled);
    if(reason)return json({success:false,status:"blocked",error:reason},409);
    // The legacy audience uses NULL city UUIDs. No cross-city broadcasts.
    const {data:rows,error:subError}=await db.from("subscribers").select("id,email,unsubscribe_token,tags").eq("status","active").is("city_id",null).limit(1000);
    if(subError)throw subError;
    // Existing weekly subscribers have not consented to a new daily cadence.
    const audience=((rows||[]) as Subscriber[]).filter(s=>(edition.newsletter_type==="weekend"||s.tags?.includes("daily-brief-opt-in"))&&s.unsubscribe_token&&s.email);
    if((rows||[]).length>=1000)return json({success:false,status:"blocked",error:"Audience exceeds pilot send limit; use a paginated delivery queue"},409);
    if(!audience.length)return json({success:false,status:"blocked",error:"No eligible active subscribers"},409);

    // Use the existing error status as a fail-closed claim until a durable
    // delivery ledger is introduced. One conditional write wins. A crash or
    // unknown provider result is never automatically retried.
    const {data:claim,error:claimError}=await db.from("newsletters").update({status:"error",error_message:"Delivery attempt in progress or unresolved; review provider records before retry."})
      .eq("id",newsletter_id).eq("status","ready").is("sent_at",null).select("id").maybeSingle();
    if(claimError)throw claimError;
    if(!claim)return json({success:false,status:"blocked",error:"Edition already claimed or no longer ready"},409);
    const resend=new Resend(resendKey);
    let sent=0,failed=0;
    for(const subscriber of audience){
      try{
        // Recheck consent immediately before the individual send.
        const {data:current,error:currentError}=await db.from("subscribers").select("id,email,unsubscribe_token,tags").eq("id",subscriber.id).eq("status","active").is("city_id",null).maybeSingle();
        if(currentError||!current||!current.email||!current.unsubscribe_token||((edition.newsletter_type||"daily")==="daily"&&!current.tags?.includes("daily-brief-opt-in"))){failed++;continue;}
        const unsub=url+"/functions/v1/unsubscribe?token="+encodeURIComponent(current.unsubscribe_token);
        // Keep original article links (no new recipient-linked pixels or URL rewriting).
        // Existing rendered sponsor links may already have newsletter-level attribution.
        const html=edition.html_body.replace(/\[UNSUBSCRIBE_URL\]/g,unsub);
        const text=edition.text_body.replace(/\[UNSUBSCRIBE_URL\]/g,unsub);
        const {data,error}=await resend.emails.send({from:"Lake Geneva Brief <newsletter@citybrief.info>",to:current.email,subject:edition.subject,html,text});
        if(error||!data?.id)failed++;else sent++;
        await new Promise(resolve=>setTimeout(resolve,150));
      }catch{failed++;}
    }
    const status=sent>0?"sent":"error";
    const {error:updateError}=await db.from("newsletters").update({
      status,sent_at:sent>0?new Date().toISOString():null,
      error_message:failed? `${failed} recipient(s) not confirmed accepted. Do not resend the edition automatically.`:null,
      metadata:{...(edition.metadata||{}),delivery_accepted:sent,delivery_unconfirmed:failed}
    }).eq("id",newsletter_id).eq("status","error");
    if(updateError)return json({success:false,status:"error",sent_count:sent,failed_count:failed,error:"Provider results not saved; review before any retry"},500);
    return json({success:sent>0,status,newsletter_id,sent_count:sent,failed_count:failed,message:sent>0?`${sent} accepted by email provider; ${failed} unconfirmed.`:"No provider acceptances confirmed; review before retry."},sent>0?200:502);
  }catch(err){console.error("[send-newsletter] request failed");return json({success:false,error:"Unable to complete delivery safely"},500);}
});
