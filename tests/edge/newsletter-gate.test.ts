import {test} from "node:test";
import assert from "node:assert/strict";
import {deliveryBlock,newsletterDateAllowed,localEditionDate} from "../../supabase/functions/_shared/newsletterGate.ts";
const edition={id:"n",city_id:"default",status:"ready",edition_date:"2026-12-04",newsletter_type:"weekend",subject:"Weekend guide",html_body:"<a href='[UNSUBSCRIBE_URL]'>unsubscribe</a>",text_body:"Unsubscribe [UNSUBSCRIBE_URL]",story_count:1,story_ids:["story"]};
test("weekend window is local Thursday through Saturday, never a backlog",()=>{
  assert.equal(newsletterDateAllowed("weekend","2026-12-04","2026-12-03"),true);
  assert.equal(newsletterDateAllowed("weekend","2026-12-04","2026-12-05"),true);
  assert.equal(newsletterDateAllowed("weekend","2026-12-04","2026-12-06"),false);
  assert.equal(newsletterDateAllowed("weekend","2026-11-27","2026-12-03"),false);
  assert.equal(localEditionDate(new Date("2026-12-02T02:00:00Z")),"2026-12-01");
});
test("invalid, sent, unconfigured and empty editions never send",()=>{
  assert.equal(deliveryBlock(edition,"2026-12-03",false),null);
  assert.equal(deliveryBlock({...edition,city_id:"other"},"2026-12-03",true),"edition_audience_not_configured");
  assert.equal(deliveryBlock({...edition,status:"sent"},"2026-12-03",true),"edition_not_ready");
  assert.equal(deliveryBlock({...edition,story_count:0},"2026-12-03",true),"empty_edition");
  assert.equal(deliveryBlock({...edition,text_body:"missing"},"2026-12-03",true),"incomplete_edition");
});
test("daily sending requires a deliberate enablement and today's edition",()=>{
  const daily={...edition,newsletter_type:"daily",edition_date:"2026-12-03"};
  assert.equal(deliveryBlock(daily,"2026-12-03",false),"daily_delivery_paused");
  assert.equal(deliveryBlock(daily,"2026-12-03",true),null);
  assert.equal(deliveryBlock(daily,"2026-12-04",true),"edition_outside_send_window");
});
