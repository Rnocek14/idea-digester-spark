// Only these reviewed, first-party candidate URLs can be requested. Do not
// accept URL parameters or crawl redirected third-party hosts.
export const RESTAURANT_CANDIDATES=[
 {key:"baker",name:"Baker House",url:"https://bakerhouse1885.com/restaurant/",identity:"baker house",location:"lake geneva"},
 {key:"barrique",name:"Barrique Bistro & Wine Bar",url:"https://barriquewinebar.com/",identity:"barrique",location:"lake geneva"},
 {key:"flat-iron",name:"Flat Iron Tap",url:"https://www.flatirontaplg.com/",identity:"flat iron tap",location:"lake geneva"},
 {key:"chophouse",name:"Geneva ChopHouse",url:"https://www.grandgeneva.com/restaurants/geneva-chophouse",identity:"chophouse",location:"lake geneva"},
 {key:"pie",name:"Lake Geneva Pie Company",url:"https://lgpie.com/",identity:"lake geneva pie company",location:"lake geneva"},
 {key:"mars",name:"Mars Resort",url:"https://mars-resort.com/",identity:"mars resort",location:"lake geneva"},
 {key:"oakfire",name:"Oakfire",url:"https://www.oakfire.pizza/visit",identity:"oakfire",location:"lake geneva"},
 {key:"popeyes",name:"Popeyes Lake Geneva",url:"https://www.popeyeslkg.com/",identity:"popeye",location:"lake geneva"},
 {key:"simple",name:"Simple Cafe",url:"https://www.simplelakegeneva.com/",identity:"simple",location:"lake geneva"},
 {key:"tuscan",name:"Tuscan Tavern & Grill",url:"https://tuscanlg.com/",identity:"tuscan",location:"lake geneva"},
] as const;
export const UNRESOLVED_RESTAURANTS=[
 {name:"531 Lake Geneva",reason:"Confirm the current operator and official website."},
 {name:"Riva Lake Geneva",reason:"Confirm the current operator and official website."},
 {name:"Sprechers Restaurant",reason:"Former business; review retirement rather than transferring its identity to a new operator."},
] as const;
type Candidate=typeof RESTAURANT_CANDIDATES[number];
export function restaurantCandidate(key:unknown){return RESTAURANT_CANDIDATES.find(c=>c.key===key)}
const host=(u:URL)=>u.hostname.toLowerCase().replace(/^www\./,"");
export function permittedProbeUrl(value:string,candidate:Candidate):boolean{
 try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&host(u)===host(new URL(candidate.url))}catch{return false}
}
export type ProbeStatus="reachable"|"identity_missing"|"blocked"|"redirect_review"|"http_error"|"not_html"|"empty"|"timeout"|"network_error";
export type ProbeResult={key:string;status:ProbeStatus;httpStatus:number|null;checkedAt:string;identityMatch:boolean;locationMatch:boolean;bytes:number;finalUrl:string;truncated:boolean};
function plain(html:string){
 return html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi," ").replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi," ").replace(/<[^>]+>/g," ").replace(/&nbsp;|&#160;/gi," ").replace(/\s+/g," ").toLowerCase().trim()
}
export async function probeRestaurantCandidate(candidate:Candidate,fetcher:typeof fetch=fetch,timeoutMs=8000):Promise<ProbeResult>{
 const checkedAt=new Date().toISOString(),controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
 let url=candidate.url,httpStatus:number|null=null,bytes=0,truncated=false;
 const result=(status:ProbeStatus,identityMatch=false,locationMatch=false):ProbeResult=>({key:candidate.key,status,httpStatus,checkedAt,identityMatch,locationMatch,bytes,finalUrl:url,truncated});
 try{
  for(let redirects=0;redirects<=2;redirects++){
   if(!permittedProbeUrl(url,candidate))return result("redirect_review");
   const response=await fetcher(url,{method:"GET",redirect:"manual",signal:controller.signal,headers:{Accept:"text/html,application/xhtml+xml","User-Agent":"LakeGenevaBrief-SourceCheck/1.0"}});
   httpStatus=response.status;
   if([301,302,303,307,308].includes(response.status)){
    const location=response.headers.get("location");
    await response.body?.cancel();
    if(!location||redirects===2)return result("redirect_review");
    let next:string;
    try{next=new URL(location,url).toString()}catch{return result("redirect_review")}
    if(!permittedProbeUrl(next,candidate))return result("redirect_review");
    url=next;continue;
   }
   if(!response.ok){await response.body?.cancel();return result([401,403,429].includes(response.status)?"blocked":"http_error")}
   if(!/text\/html|application\/xhtml\+xml/i.test(response.headers.get("content-type")||"")){await response.body?.cancel();return result("not_html")}
   if(!response.body)return result("empty");
   const reader=response.body.getReader(),decoder=new TextDecoder(),cap=512*1024;
   let html="";
   try{
    while(bytes<cap){
     const next=await reader.read();if(next.done)break;
     const chunk=next.value.subarray(0,cap-bytes);bytes+=chunk.byteLength;html+=decoder.decode(chunk,{stream:true});
     if(bytes>=cap){truncated=true;break;}
    }
    html+=decoder.decode();
   }finally{await reader.cancel().catch(()=>undefined)}
   const text=plain(html);
   if(/just a moment|one moment, please|checking your browser|verify you are human|please wait while your request is being verified|access denied/.test(text.slice(0,1200)))return result("blocked");
   if(text.length<80)return result("empty");
   const identity=text.includes(candidate.identity),location=text.includes(candidate.location);
   // This is only an identity hint from fetched HTML. A human still checks the
   // operator, exact location, rights and current details before adoption.
   return result(identity&&location?"reachable":"identity_missing",identity,location);
  }
  return result("redirect_review");
 }catch(err){return result(controller.signal.aborted||/abort|timeout/i.test(String(err))?"timeout":"network_error")}
 finally{clearTimeout(timer)}
}
