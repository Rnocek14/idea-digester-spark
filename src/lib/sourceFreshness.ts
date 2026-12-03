export type SourceFreshnessStatus="healthy"|"warning"|"critical"|"dormant";
export type SourceFreshnessInput={
 status:string|null;
 last_fetched_at?:string|null;
 last_successful_fetch_at?:string|null;
 fetch_frequency_minutes?:number|null;
 last_error_code?:string|null;
};
const MINUTE=60000;
function validStamp(value:string|null|undefined,now:number){
 const ms=Date.parse(value||"");return Number.isFinite(ms)&&ms<=now+5*MINUTE?ms:null;
}
/** A successful fetch, not a mere attempt or count of old stories, is the
 * evidence of freshness. Allow twice the configured polling cadence before
 * warning, and four times before critical (minimum 1h and 2h respectively). */
export function sourceFreshness(source:SourceFreshnessInput,now=Date.now()):{status:SourceFreshnessStatus;reason:string}{
 if(source.status==="error")return {status:"critical",reason:"Disabled after a source error"};
 if(source.status!=="active")return {status:"dormant",reason:"Source is not active"};
 const success=validStamp(source.last_successful_fetch_at,now);
 const attempt=validStamp(source.last_fetched_at,now);
 if(success===null)return {status:"critical",reason:attempt===null?"No successful fetch recorded · not yet attempted":"Attempted, no successful fetch recorded"};
 const raw=Number(source.fetch_frequency_minutes);
 const cadence=Number.isFinite(raw)&&raw>0?Math.min(raw,10080):60;
 const age=Math.max(0,now-success);
 if(age>Math.max(120,4*cadence)*MINUTE)return {status:"critical",reason:"Successful fetch is overdue"};
 if(source.last_error_code&&attempt!==null&&attempt>success)return {status:"warning",reason:"Latest recorded attempt failed after the last success"};
 if(age>Math.max(60,2*cadence)*MINUTE)return {status:"warning",reason:"Successful fetch is getting stale"};
 return {status:"healthy",reason:"Successful fetch within expected cadence"};
}
