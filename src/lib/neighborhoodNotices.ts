import {publicRecordId} from "./localSharing";
export const NOTICE_TYPES=[
 {key:"lost-found",label:"Lost & found"},{key:"garage-sale",label:"Garage sales"},{key:"fundraiser",label:"Fundraisers"},
 {key:"volunteer",label:"Volunteer opportunities"},{key:"announcement",label:"Community announcements"},{key:"recommendation",label:"Local recommendations"},
] as const;
export type NoticeKind=typeof NOTICE_TYPES[number]["key"];
export const NOTICE_PREFIX="Neighborhood board · ";
export const NOTICE_DAYS=14;
export function noticeType(key:string|null|undefined){return NOTICE_TYPES.find(t=>t.key===key)}
export function noticeRequest(kind:string,body:string){const type=noticeType(kind);return type?NOTICE_PREFIX+type.key+"\n"+body.trim():null}
export function parseNoticeRequest(body:string){
 if(!body.startsWith(NOTICE_PREFIX))return null;
 const nl=body.indexOf("\n"),type=nl<0?undefined:noticeType(body.slice(NOTICE_PREFIX.length,nl));
 return type?{kind:type.key,body:body.slice(nl+1).trim()}:null;
}
export function noticeSlug(kind:NoticeKind,id:string){const safe=publicRecordId(id);if(!safe)throw Error("Invalid submission ID");return "notice-"+kind+"-"+safe}
export function noticeTypeFromSlug(slug:string){return NOTICE_TYPES.find(t=>slug.startsWith("notice-"+t.key+"-")&&publicRecordId(slug.slice(("notice-"+t.key+"-").length)))}
export function noticeCutoff(now:Date){return new Date(now.getTime()-NOTICE_DAYS*86400000).toISOString()}
export function isCurrentNotice(post:{slug:string;published_at:string|null},now:Date){
 const when=Date.parse(post.published_at||"");
 return !!noticeTypeFromSlug(post.slug)&&Number.isFinite(when)&&when<=now.getTime()&&when>now.getTime()-NOTICE_DAYS*86400000;
}
