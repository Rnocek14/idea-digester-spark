import {describe,it,expect} from "vitest";
import {businessStoryImpact} from "./businessStoryImpact";
const id="11111111-1111-4111-8111-111111111111",other="22222222-2222-4222-8222-222222222222";
const story={id,business_name:"Example shop",headline:"Verified story"};
const event=(session_id:string,event_type:string,metadata:unknown,entity_id=id)=>({session_id,event_type,metadata,entity_id});
describe("business story impact",()=>{
 it("counts distinct observed browsers, tagged landing browsers, and qualifying reads without matching emails to sessions",()=>{
  const result=businessStoryImpact([story],[event("a","detail_view",{business_story_share:true}),event("a","detail_view",{business_story_share:true}),event("a","detail_read_complete",{business_story_share:true}),event("b","detail_view",{}),event("b","detail_read_complete",{business_story_share:true}),event("anon","detail_view",{business_story_share:true}),event("c","detail_view",{business_story_share:"true"}),event("x","detail_view",{business_story_share:true},other)],[{source:"campaign:story-"+id},{source:"campaign:story-"+other},{source:null}]);
  expect(result).toEqual([{...story,browsers:3,tagged:1,reads:1,signupRecords:1}]);
 });
 it("keeps unrelated and unpublished IDs out and does not fabricate activity",()=>{
  expect(businessStoryImpact([story],[],[])).toEqual([{...story,browsers:0,tagged:0,reads:0,signupRecords:0}]);
  expect(businessStoryImpact([],[],[{source:"campaign:story-"+id}])).toEqual([]);
 });
});
