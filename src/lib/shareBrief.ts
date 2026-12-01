/** Only share the public route, without reader identifiers or query parameters. */
export function publicShareUrl(path:string,origin:string):string {
  const url=new URL(path,origin);
  if(url.origin!==new URL(origin).origin)throw Error("Only local Brief links can be shared.");
  url.search="";url.hash="";
  return url.toString();
}
export async function shareBrief(title:string,url:string):Promise<"shared"|"copied"|"cancelled"|"unavailable"> {
  if(typeof navigator==="undefined")return "unavailable";
  if(typeof navigator.share==="function"){
    try{await navigator.share({title,url});return "shared";}
    catch(err){if(err instanceof DOMException&&err.name==="AbortError")return "cancelled";}
  }
  try{await navigator.clipboard.writeText(url);return "copied";}catch{return "unavailable";}
}
