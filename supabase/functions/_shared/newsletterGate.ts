/** Pilot-wide send rules. Future cities need explicit audience mapping and
 * a (city, type, date) unique edition constraint before they can send. */
export function localEditionDate(now=new Date()):string {
  const parts=new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
  const get=(type:string)=>parts.find(p=>p.type===type)?.value||"";
  return [get("year"),get("month"),get("day")].join("-");
}
export function newsletterDateAllowed(type:string,date:string,today:string):boolean {
  if(type==="daily")return date===today;
  if(type!=="weekend"||!/^\d{4}-\d{2}-\d{2}$/.test(date))return false;
  const friday=new Date(date+"T12:00:00Z");
  if(friday.getUTCDay()!==5)return false;
  const delta=(Date.parse(today+"T12:00:00Z")-friday.getTime())/86400000;
  return delta>=-1&&delta<=1; // Thursday preview/send, Friday or Saturday; never an old weekend.
}
export type Edition={id:string;city_id:string;status:string;sent_at?:string|null;edition_date:string;newsletter_type?:string|null;subject:string;html_body:string;text_body:string;story_count:number;story_ids:string[]};
export function deliveryBlock(edition:Edition,today:string,dailyEnabled:boolean):string|null {
  if(edition.city_id!=="default")return "edition_audience_not_configured";
  if(edition.status!=="ready"||edition.sent_at)return "edition_not_ready";
  const type=edition.newsletter_type||"daily";
  if(!newsletterDateAllowed(type,edition.edition_date,today))return "edition_outside_send_window";
  if(type==="daily"&&!dailyEnabled)return "daily_delivery_paused";
  if(!edition.story_count||!edition.story_ids?.length)return "empty_edition";
  if(!edition.subject?.trim()||!edition.html_body?.includes("[UNSUBSCRIBE_URL]")||!edition.text_body?.includes("[UNSUBSCRIBE_URL]")||edition.html_body.includes("PLACEHOLDER")||edition.html_body.includes("{{NEWSLETTER_ID}}"))return "incomplete_edition";
  return null;
}
export async function requestNewsletterDelivery(url:string,key:string,id:string):Promise<{success:boolean;status:string;sent_count:number;failed_count:number;message?:string}> {
  const res=await fetch(url+"/functions/v1/send-newsletter",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${key}`},body:JSON.stringify({newsletter_id:id})});
  const result=await res.json().catch(()=>({}));
  return {success:res.ok&&result.success===true,status:result.status||"blocked",sent_count:Number(result.sent_count||0),failed_count:Number(result.failed_count||0),message:result.message||result.error||(!res.ok?"Delivery blocked":undefined)};
}
