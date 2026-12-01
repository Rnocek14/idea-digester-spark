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
  try { window.localStorage.setItem(SUBSCRIBE_SNOOZE_KEY,String(Date.now()+86400000)); } catch { /* private browsing */ }
  window.dispatchEvent(new Event(SUBSCRIBE_ACCEPTED_EVENT));
}
/** Only the server may create an active subscriber, after email proof. */
export async function subscribeBrief(raw:string,context:string,cityId:string,challenge:string):Promise<void>{
 const email=normalizedEmail(raw);
 if(!email)throw Error("Enter a valid email address.");
 if(cityId!=="default")throw Error("Email subscriptions for this edition are not open yet.");
 if(!challenge)throw Error("Complete the verification first.");
 const {data,error}=await supabase.functions.invoke("brief-subscribe",{body:{
  action:"request",city_id:cityId,email,source:attributedSource(getSubscribeSource(context),captureCampaign()),
  referral:getReferralCode(),consent:"weekly-v1",challenge,
 }});
 if(error||data?.accepted!==true)throw Error("We couldn't process your request. Please try again.");
 acceptedSignup();
}
export async function confirmBrief(token:string):Promise<boolean>{
 if(!/^[a-f0-9]{64}$/.test(token))return false;
 const {data,error}=await supabase.functions.invoke("brief-subscribe",{body:{action:"confirm",city_id:"default",token}});
 if(error)throw Error("Confirmation unavailable. Please try again.");
 return data?.confirmed===true;
}
