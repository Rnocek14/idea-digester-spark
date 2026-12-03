/** Only explicitly public record identifiers can be carried in a shared URL.
 * No campaign identifiers, search text, reader IDs or private drafts. */
export type LocalShareKind = "place" | "note";
export function publicRecordId(value: string | null | undefined): string | null {
  return value && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value.toLowerCase() : null;
}
export function localRecordPath(kind: LocalShareKind,id:string): string {
  const safe = publicRecordId(id);
  const path = kind === "place" ? "/directory" : "/community/local-love";
  return safe ? path+"?"+kind+"="+encodeURIComponent(safe) : path;
}
