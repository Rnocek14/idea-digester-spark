// Meta Page Feed API. Pin a supported version and review its lifecycle before deployment.
// No provider error body or credential is returned to callers.
export const FACEBOOK_GRAPH_VERSION="v26.0";
export type FacebookPayload={pageId:string;pageToken:string;approvedHost:string;message:string;link:string};
export type FacebookResult={status:"accepted"|"blocked"|"failed"|"uncertain";code:string;providerId?:string};
export async function publishFacebookCalendar(input:FacebookPayload,request:typeof fetch=fetch):Promise<FacebookResult>{
 let link:URL;
 try{link=new URL(input.link);}catch{return {status:"blocked",code:"invalid_link"};}
 if(!/^[0-9]{1,32}$/.test(input.pageId)||!input.pageToken||
    link.protocol!=="https:"||link.host!==input.approvedHost||link.username||link.password||link.hash||
    link.pathname!=="/events"||[...link.searchParams.keys()].length!==1||
    !/^growth-weekly-\d{8}$/.test(link.searchParams.get("campaign")||"")||
    !input.message.trim()||input.message.length>2000)return {status:"blocked",code:"invalid_payload"};
 const graph="https://graph.facebook.com/"+FACEBOOK_GRAPH_VERSION;
 const headers={Authorization:"Bearer "+input.pageToken};
 // Check the token is actually for the approved Page, not a personal profile
 // or a different city's Page. Identity failure cannot trigger a write.
 try{
   const res=await request(graph+"/me?fields=id",{headers,redirect:"error",signal:AbortSignal.timeout(8000)});
   if(!res.ok)return {status:"blocked",code:"page_identity_http_"+res.status};
   const data=await res.json();
   if(data?.id!==input.pageId)return {status:"blocked",code:"page_identity_mismatch"};
 }catch{return {status:"blocked",code:"page_identity_unavailable"};}
 try{
   const message=input.message.endsWith(input.link)?input.message.slice(0,-input.link.length).trim():input.message;
   const res=await request(graph+"/"+input.pageId+"/feed",{
     method:"POST",headers:{...headers,"Content-Type":"application/x-www-form-urlencoded"},
     body:new URLSearchParams({message,link:input.link,published:"true"}),redirect:"error",signal:AbortSignal.timeout(12000),
   });
   // A timeout, server error, or malformed success could follow a real post.
   // No automatic retry of the same campaign, even for explicit rejection.
   if(!res.ok)return {status:res.status>=500?"uncertain":"failed",code:"page_post_http_"+res.status};
   const body=await res.json();
   if(typeof body?.id!=="string"||!(/^[0-9]+(?:_[0-9]+)?$/).test(body.id))return {status:"uncertain",code:"missing_provider_receipt"};
   return {status:"accepted",code:"provider_accepted",providerId:body.id};
 }catch{return {status:"uncertain",code:"page_post_outcome_unknown"};}
}
