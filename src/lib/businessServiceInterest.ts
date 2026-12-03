import {advertisingInterestNotes,advertisingInterestScope,type AdReach} from "./advertisingInterest";
export const BUSINESS_SERVICES=["advertising","website","marketing","both"] as const;
export type BusinessService=typeof BUSINESS_SERVICES[number];
export const BUSINESS_SERVICE_LABELS:Record<BusinessService,string>={advertising:"Advertising",website:"Website design & care",marketing:"Social media & marketing",both:"Website & marketing"};
export function businessService(value:unknown):BusinessService|null{return BUSINESS_SERVICES.find(s=>s===value)||null}
export function businessInquiryNotes(service:BusinessService,edition:string,scope:AdReach,markets:string,notes:string){
 if(service==="advertising")return advertisingInterestNotes(scope,edition,markets,notes).slice(0,1000);
 const safe=edition.replace(/[\r\n\t]+/g," ").trim().slice(0,120)||"Current edition";
 return ["Service interest: "+BUSINESS_SERVICE_LABELS[service],"Inquiry from: "+safe,notes.trim().slice(0,600)].filter(Boolean).join("\n").slice(0,1000);
}
export function inquiryService(notes:string|null|undefined):BusinessService|null{
 if(advertisingInterestScope(notes))return "advertising";
 const first=notes?.split("\n",1)[0];
 return BUSINESS_SERVICES.find(s=>s!=="advertising"&&first==="Service interest: "+BUSINESS_SERVICE_LABELS[s])||null;
}
