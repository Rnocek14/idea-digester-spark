/** Scheduling and outcome rules shared by the pilot restaurant workers.
 * Never confuse a request attempt, an empty extraction or HTTP 200 with a
 * successful refresh of a source. All time arguments are UTC milliseconds. */
export type RestaurantSource = {
 id: string;
 name: string;
 status: string;
 city_id: string;
 category: string | null;
 type: string;
 last_fetched_at: string | null;
 last_successful_fetch_at: string | null;
 last_error_code?: string | null;
 fetch_frequency_minutes?: number | null;
};
export const RESTAURANT_TYPES = ["diy-scrape","firecrawl"] as const;
const HOUR = 3600000;
function time(s:string|null|undefined):number {
 const n=Date.parse(s||"");return Number.isFinite(n)?n:-Infinity;
}
export function dueRestaurantSources<T extends RestaurantSource>(rows:readonly T[],now:number,limit=1):T[]{
 return rows.filter(s=>{
  if(s.status!=="active"||s.city_id!=="default"||s.category!=="restaurant"||!RESTAURANT_TYPES.some(t=>t===s.type))return false;
  const attempt=time(s.last_fetched_at),success=time(s.last_successful_fetch_at);
  const minutes=Number(s.fetch_frequency_minutes);
  const cadence=Number.isFinite(minutes)&&minutes>0?Math.max(60,minutes)*60000:7*24*HOUR;
  // Successful sources keep their own cadence; failures get a bounded retry
  // window. Even a never-attempted source cannot starve behind a bad source.
  if(attempt>now||success>now)return false;
  if(attempt>success&&now-attempt<12*HOUR)return false;
  return now-success>=cadence;
 }).sort((a,b)=>time(a.last_fetched_at)-time(b.last_fetched_at)||time(a.last_successful_fetch_at)-time(b.last_successful_fetch_at)||a.id.localeCompare(b.id)).slice(0,Math.max(1,Math.min(2,Math.trunc(limit)||1)));
}
export function restaurantFailureCode(error:unknown):string {
 const message=String(error).toLowerCase();
 if(/dns|lookup address|name or service not known/.test(message))return "restaurant_dns";
 if(/timeout|aborterror|timed out/.test(message))return "restaurant_timeout";
 if(/http 403|http 429|rate limit/.test(message))return "restaurant_blocked";
 if(/http 404/.test(message))return "restaurant_not_found";
 if(/empty|no extraction|no usable|no content/.test(message))return "restaurant_empty";
 if(/openai error|ai provider|ai extraction/.test(message))return "restaurant_ai";
 if(/database|db error|write failed|claim failed/.test(message))return "restaurant_write";
 return "restaurant_failed";
}
export function successfulRestaurantRun(payload:unknown):boolean{
 if(!payload||typeof payload!=="object")return false;
 const x=payload as Record<string,unknown>;
 return x.success===true&&typeof x.processed==="number"&&Number.isInteger(x.processed)&&x.processed>0&&x.successful===x.processed;
}
export function restaurantRunTotals(results:readonly {success:boolean}[]){
 const successful=results.filter(r=>r.success).length;
 return {success:results.length>0&&successful===results.length,processed:results.length,successful,failed:results.length-successful};
}
export function restaurantBatchSize(value:unknown,max=2){
 const n=Number(value);
 return Number.isFinite(n)?Math.min(max,Math.max(1,Math.trunc(n))):1;
}
/** A scraped snippet must exist as a full normalized phrase, not a guessed
 * URL or a tiny prefix. This is evidence for a claim, not human verification. */
export function hasRestaurantEvidence(snippet:string|undefined,content:string|undefined):boolean{
 const norm=(s:string)=>s.normalize("NFKC").toLowerCase().replace(/\s+/g," ").trim();
 const phrase=norm(snippet||"");
 return phrase.length>=16&&norm(content||"").includes(phrase);
}

export const HUMAN_REVIEWED_DEAL_STATUSES=["verified","community_verified","manual_verified"] as const;
export function isHumanReviewedDeal(status:unknown){return HUMAN_REVIEWED_DEAL_STATUSES.some(s=>s===status)}
