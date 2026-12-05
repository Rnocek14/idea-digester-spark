import {businessStoryCampaign,publicRecordId} from "./localSharing";
export type ImpactStory={id:string;business_name:string;headline:string};
export type ImpactEvent={entity_id:string|null;session_id:string|null;event_type:string;metadata:unknown};
export type ImpactSignup={source:string|null};
export function businessStoryImpact(stories:readonly ImpactStory[],events:readonly ImpactEvent[],signups:readonly ImpactSignup[]){
 const byId=new Map(stories.filter(s=>publicRecordId(s.id)===s.id).map(s=>[s.id,{story:s,browsers:new Set<string>(),tagged:new Set<string>(),reads:new Set<string>(),signups:0}]));
 const bySource=new Map(Array.from(byId.values(),s=>["campaign:"+businessStoryCampaign(s.story.id),s]));
 for(const e of events){
  const item=e.entity_id?byId.get(e.entity_id):undefined;
  if(!item||!e.session_id||["anon","ssr"].includes(e.session_id))continue;
  const tagged=typeof e.metadata==="object"&&e.metadata!==null&&!Array.isArray(e.metadata)&&(e.metadata as Record<string,unknown>).business_story_share===true;
  if(e.event_type==="detail_view"){item.browsers.add(e.session_id);if(tagged)item.tagged.add(e.session_id)}
  if(e.event_type==="detail_read_complete"&&tagged)item.reads.add(e.session_id);
 }
 for(const s of signups){const item=s.source?bySource.get(s.source):undefined;if(item)item.signups++}
 return Array.from(byId.values(),s=>({...s.story,browsers:s.browsers.size,tagged:s.tagged.size,reads:[...s.reads].filter(id=>s.tagged.has(id)).length,signupRecords:s.signups})).sort((a,b)=>b.tagged-a.tagged||b.signupRecords-a.signupRecords||a.business_name.localeCompare(b.business_name));
}
