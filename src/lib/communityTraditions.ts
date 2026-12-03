import {publicRecordId} from "./localSharing";
export const PASSPORT_STOPS=[
 {id:"shore",title:"Walk a stretch of the Shore Path",path:"/guides/lake-geneva-shore-path",pilotOnly:true},
 {id:"history",title:"Discover a local landmark",path:"/guides/yerkes-observatory",pilotOnly:true},
 {id:"meal",title:"Enjoy something from a local restaurant",path:"/eats",pilotOnly:false},
 {id:"shop",title:"Visit a locally listed shop or service",path:"/directory",pilotOnly:false},
 {id:"event",title:"Take part in a local event",path:"/events",pilotOnly:false},
 {id:"kindness",title:"Share a little local love",path:"/submit?kind=local_love",pilotOnly:false},
] as const;
export function passportStops(city:string){return PASSPORT_STOPS.filter(s=>!s.pilotOnly||city==="default")}
export type Keeps={places:string[];stamps:string[]};
export const EMPTY_KEEPS:Keeps={places:[],stamps:[]};
export const KEEPS_CHANGE="brief-local-keeps-change";
export const keepsKey=(city:string)=>"brief-local-keeps-v1:"+city;
export function decodeKeeps(raw:string|null,city:string):Keeps{
 try{
  if(!raw||raw.length>20000)return EMPTY_KEEPS;
  const data=JSON.parse(raw);
  const places=Array.isArray(data?.places)?Array.from(new Set<string>(data.places.map((x:unknown)=>typeof x==="string"?publicRecordId(x):null).filter((x:unknown):x is string=>typeof x==="string"))).slice(0,100):[];
  const stamps=Array.isArray(data?.stamps)?passportStops(city).filter(s=>data.stamps.includes(s.id)).map(s=>s.id):[];
  return {places,stamps};
 }catch{return EMPTY_KEEPS}
}
export function toggleKeep(items:Keeps,city:string,kind:keyof Keeps,id:string):Keeps{
 const valid=kind==="places"?publicRecordId(id):passportStops(city).some(s=>s.id===id)?id:null;
 if(!valid)throw Error("This item cannot be saved.");
 const current=items[kind];
 if(current.includes(valid))return {...items,[kind]:current.filter(x=>x!==valid)};
 if(current.length>=100)throw Error("Remove an older favorite first.");
 return {...items,[kind]:[...current,valid]};
}
