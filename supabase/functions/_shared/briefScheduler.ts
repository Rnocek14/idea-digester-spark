import { createClient } from "https://esm.sh/@supabase/supabase-js@2.84.0";

/** Only the three scheduled editorial generators use this credential.
 * Never accept it on the sender, general admin functions or public APIs. */
export async function validBriefSchedule(req: Request): Promise<boolean> {
  const secret=req.headers.get("X-Brief-Schedule-Secret")||"";
  if(!/^[a-f0-9]{64}$/.test(secret))return false;
  const url=Deno.env.get("SUPABASE_URL"), key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!key)return false;
  try{
    const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(secret));
    const candidate_sha256=Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,"0")).join("");
    const {data,error}=await createClient(url,key).rpc("verify_brief_schedule_secret",{candidate_sha256});
    return !error&&data===true;
  }catch{return false;}
}
export function scheduleOptions(body: unknown,scheduled: boolean){
  const value=body&&typeof body==="object"?body as Record<string,unknown>:{};
  return {
    authProbe:value["auth_probe"]===true,
    force:!scheduled&&value["force"]===true,
    sendNow:!scheduled&&value["sendNow"]===true,
  };
}
