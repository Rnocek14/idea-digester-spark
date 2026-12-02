import { captureCampaign, attributedSource } from "@/lib/briefCampaigns";
import { supabase } from "@/integrations/supabase/client";
import { getSubscribeSource, getReferralCode } from "@/lib/referralTracking";

export function normalizedEmail(raw: string): string | null {
  const email=raw.trim().toLowerCase();
  return email.length<=254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}
export const SUBSCRIBE_SNOOZE_KEY="subscribe-banner-dismissed-until";
export const SUBSCRIBE_ACCEPTED_EVENT="brief:signup-accepted";
export function acceptedSignup(): void {
  if(typeof window==="undefined")return;
  try { window.localStorage.setItem(SUBSCRIBE_SNOOZE_KEY,String(Date.now()+90*86400000)); } catch { /* private browsing */ }
  window.dispatchEvent(new Event(SUBSCRIBE_ACCEPTED_EVENT));
}
/** Do not look up or expose a subscriber's status publicly. A duplicate could
 * be an unsubscribed address; never silently reactivate it. */
export async function subscribeBrief(raw:string, context:string, cityId:string): Promise<void> {
  const email=normalizedEmail(raw);
  if(!email)throw Error("Enter a valid email address.");
  // subscribers.city_id is a legacy UUID, not the text edition key. The pilot
  // audience uses NULL. Fail closed on other editions until the schema is migrated.
  if(cityId!=="default")throw Error("Email subscriptions for this edition are not open yet.");
  const {error}=await supabase.from("subscribers").insert({
    email,source:attributedSource(getSubscribeSource(context),captureCampaign()),status:"active",referred_by_code:getReferralCode(),
  });
  if(error && error.code!=="23505")throw Error("We couldn't save your request. Please try again.");
  acceptedSignup();
}

// The confirmation route is deployed ahead of the opt-in cutover.
export async function confirmBrief(token:string):Promise<boolean>{
 if(!/^[a-f0-9]{64}$/.test(token))return false;
 const {data,error}=await supabase.functions.invoke("brief-subscribe",{body:{action:"confirm",city_id:"default",token}});
 if(error)throw Error("Confirmation unavailable. Please try again.");
 return data?.confirmed===true;
}
