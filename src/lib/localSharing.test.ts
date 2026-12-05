import {describe,it,expect} from "vitest";
import {businessStoryPath,businessStoryCampaign,businessStorySharePath,matchesBusinessStoryShare,localRecordPath,publicRecordId} from "./localSharing";
describe("shareable public local records",()=>{
 const id="11111111-1111-4111-8111-111111111111";
 it("links directly to an exact public record",()=>{
  expect(localRecordPath("place",id)).toBe("/directory?place="+id);
  expect(localRecordPath("note",id)).toBe("/community/local-love?note="+id);
 });
 it("shares only an exact public business story",()=>{
  expect(businessStoryPath(id.toUpperCase())).toBe("/businesses?story="+id);
  expect(businessStoryPath(id+"&private=1")).toBe("/businesses#main-street");
  expect(businessStoryPath()).toBe("/businesses#main-street");
 });
 it("creates a public-story distribution code without a visitor or owner ID",()=>{
  const path=businessStorySharePath(id);
  expect(path).toBe("/businesses?story="+id+"&campaign=story-"+id);
  expect(businessStoryCampaign(id)).toHaveLength(42);
  expect(matchesBusinessStoryShare(id,path.split("?")[1]!)).toBe(true);
  expect(matchesBusinessStoryShare(id,"?story="+id+"&campaign=story-other")).toBe(false);
  expect(matchesBusinessStoryShare(id,"?story="+id+"&campaign=story-"+id+"&campaign=other")).toBe(false);
  expect(businessStorySharePath(id+"&secret=1")).toBe("/businesses#main-street");
 });
 it("does not propagate untrusted parameters or malformed identifiers",()=>{
  expect(localRecordPath("place",id+"&campaign=private")).toBe("/directory");
  expect(localRecordPath("note","https://example.com")).toBe("/community/local-love");
  expect(publicRecordId(null)).toBeNull();
  expect(publicRecordId("")).toBeNull();
 });
});
