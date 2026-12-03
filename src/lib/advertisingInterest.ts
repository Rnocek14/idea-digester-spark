/** Inquiry-only reach, not a promise of inventory, payment or delivery. */
export const AD_REACH=["local","regional","national"] as const;
export type AdReach=typeof AD_REACH[number];
export const AD_REACH_LABELS:Record<AdReach,string>={
 local:"Local edition",regional:"Regional network (future)",national:"National network (future)"
};
const MARKER="Campaign interest: ";
export function advertisingInterestNotes(scope:AdReach,edition:string,markets:string,notes:string){
 const oneLine=(s:string)=>s.replace(/[\r\n\t]+/g," ").trim();
 const safeEdition=oneLine(edition).slice(0,120)||"Current edition";
 const safeMarkets=oneLine(markets).slice(0,250);
 return [MARKER+AD_REACH_LABELS[scope],"Inquiry from: "+safeEdition,safeMarkets?"Requested markets: "+safeMarkets:"",notes.trim().slice(0,600)].filter(Boolean).join("\n");
}
export function advertisingInterestScope(notes:string|null|undefined):AdReach|null{
 const first=notes?.split("\n",1)[0];
 return AD_REACH.find(s=>first===MARKER+AD_REACH_LABELS[s])||null;
}
