/** Only explicitly public record identifiers can be carried in a shared URL.
 * Canonical record paths never carry campaign IDs, search text, reader IDs or private drafts. */
export type LocalShareKind = "place" | "note";
export function publicRecordId(value: string | null | undefined): string | null {
  return value && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value.toLowerCase() : null;
}
export function localRecordPath(kind: LocalShareKind,id:string): string {
  const safe = publicRecordId(id);
  const path = kind === "place" ? "/directory" : "/community/local-love";
  return safe ? path+"?"+kind+"="+encodeURIComponent(safe) : path;
}

/** Story shares carry only an approved public record ID, never the current preview host or query. */
export function businessStoryPath(id?:string|null):string {
  const safe=publicRecordId(id);
  return safe?"/businesses?story="+encodeURIComponent(safe):"/businesses#main-street";
}

/** A separate, public-story-only distribution code; never a person or owner identifier. */
export function businessStoryCampaign(id:string|null|undefined):string|null {
 const safe=publicRecordId(id);return safe?"story-"+safe:null;
}
export function businessStorySharePath(id:string|null|undefined):string {
 const code=businessStoryCampaign(id);return code?businessStoryPath(id)+"&campaign="+code:businessStoryPath();
}
export function matchesBusinessStoryShare(id:string|null|undefined,search:string):boolean {
 const safe=publicRecordId(id),code=businessStoryCampaign(id),params=new URLSearchParams(search);
 return !!safe&&!!code&&params.getAll("story").length===1&&publicRecordId(params.get("story"))===safe&&params.getAll("campaign").length===1&&params.get("campaign")===code;
}
