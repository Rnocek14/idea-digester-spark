import {describe,it,expect} from "vitest";
import {businessTip,isBusinessTip,businessStoryInvite,storyEditorCanPublish,storyDraftId} from "./businessParticipation";
describe("business participation",()=>{
 it("builds private business tips and validates body limits",()=>{
  expect(businessTip("A shop","We are hosting a community event.")).toBe("Business update: A shop\nWe are hosting a community event.");
  expect(isBusinessTip("Business update: Existing legacy submission")).toBe(true);
  expect(isBusinessTip("Directory suggestion: A shop")).toBe(false);
  expect(()=>businessTip("","We have an update")).toThrow();
  expect(()=>businessTip("A shop","x".repeat(2000))).toThrow();
 });
 it("uses a deterministic request-linked draft identifier",()=>{
  const id="11111111-1111-4111-8111-111111111111";
  expect(storyDraftId(id)).toBe(id);expect(storyDraftId(null)).toBeUndefined();expect(()=>storyDraftId("wrong")).toThrow();
 });
 it("requires explicit review and a source before approval",()=>{
  const text="A local business is holding an event.";
  expect(storyEditorCanPublish(text,"Owner confirmed by email, Dec 2",true)).toBe(true);
  expect(storyEditorCanPublish(text,"",true)).toBe(false);
  expect(storyEditorCanPublish(text,"Public website",false)).toBe(false);
  expect(storyEditorCanPublish("Short","Public website",true)).toBe(false);
 });
 it("offers a free editorial invitation without promising a feature or a sale",()=>{
  const text=businessStoryInvite("A shop","Lake Geneva Brief","https://lakegenevabrief.com/");
  expect(text).toContain("A shop");expect(text).toContain("editorial consideration is free");expect(text).toContain("https://lakegenevabrief.com/submit?kind=tip&topic=business");
  expect(()=>businessStoryInvite("A shop","Brief","http://localhost")).toThrow();
 });
});
