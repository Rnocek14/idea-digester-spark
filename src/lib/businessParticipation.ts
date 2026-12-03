import {publicRecordId} from "./localSharing";
export const BUSINESS_TIP_PREFIX="Business update: ";
export function businessTip(name:string,body:string){
 const n=name.trim(),b=body.trim();
 if(n.length<2||n.length>120||b.length<10)throw Error("Add a business name and a few details.");
 const text=BUSINESS_TIP_PREFIX+n+"\n"+b;
 if(text.length>2000)throw Error("Please shorten your update.");
 return text;
}
export function isBusinessTip(body:string){return body.startsWith(BUSINESS_TIP_PREFIX)&&body.slice(BUSINESS_TIP_PREFIX.length).trim().length>0}
export function businessStoryInvite(name:string,siteName:string,origin:string){
 const url=new URL("/submit?kind=tip&topic=business",origin);
 if(url.protocol!=="https:")throw Error("Use the public HTTPS edition address.");
 return "Hi"+(name.trim()?" "+name.trim():"")+"! "+siteName+" is collecting local business stories: new openings, seasonal updates, events and the people behind our local shops. We'd love to hear what's new with you. Sharing an update for editorial consideration is free, with no purchase required. Send your details here: "+url.toString()+" — The Brief";
}
export function storyEditorCanPublish(body:string,citation:string,confirmed:boolean){
 return confirmed&&body.trim().length>=20&&body.trim().length<=6000&&citation.trim().length>=3;
}
export function storyDraftId(tipId:string|null){
 if(!tipId)return undefined;
 const id=publicRecordId(tipId);if(!id)throw Error("Invalid source request.");
 return id;
}
