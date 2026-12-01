// Limit attribution to opaque campaign codes. Never retain arbitrary URL text.
export function validReferral(value:string|null):string|null {
  return value&&/^[A-Za-z0-9_-]{1,64}$/.test(value)?value:null;
}
export const getReferralCode=():string|null=>{
  if(typeof window==="undefined")return null;
  const ref=validReferral(new URLSearchParams(window.location.search).get("ref"));
  try{
    if(ref){window.sessionStorage.setItem("lgb_ref",ref);return ref;}
    return validReferral(window.sessionStorage.getItem("lgb_ref"));
  }catch{return ref;}
};
export const getReferralSource=():string=>getReferralCode()||"direct";
// Keep placement distinct from the referral code (stored in its own column).
export const getSubscribeSource=(context?:string):string=>context||"direct";

// Reward tiers based on referral count
export const REFERRAL_TIERS = [
  { count: 1, name: 'Supporter', badge: '⭐', benefit: 'Early access to breaking news' },
  { count: 3, name: 'Advocate', badge: '🌟', benefit: 'Name in newsletter credits' },
  { count: 5, name: 'Ambassador', badge: '💫', benefit: 'Exclusive local deals' },
  { count: 10, name: 'Champion', badge: '🏆', benefit: 'VIP event invites' },
] as const;

export const getCurrentTier = (referralCount: number) => {
  // Find the highest tier the user qualifies for
  for (let i = REFERRAL_TIERS.length - 1; i >= 0; i--) {
    if (referralCount >= REFERRAL_TIERS[i]!.count) {
      return REFERRAL_TIERS[i];
    }
  }
  return null;
};

export const getNextTier = (referralCount: number) => {
  for (const tier of REFERRAL_TIERS) {
    if (referralCount < tier.count) {
      return tier;
    }
  }
  return null;
};
