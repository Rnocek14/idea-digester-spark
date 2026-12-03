import {describe,it,expect} from "vitest";
import {advertisingInterestNotes,advertisingInterestScope} from "./advertisingInterest";
describe("advertising interest",()=>{
 it("distinguishes local and future-network inquiries without implying a sale",()=>{
  const local=advertisingInterestNotes("local","Lake Geneva Brief","","Reach local readers");
  expect(advertisingInterestScope(local)).toBe("local");
  const regional=advertisingInterestNotes("regional","Lake Geneva Brief","Southern Wisconsin","Home services");
  expect(advertisingInterestScope(regional)).toBe("regional");
  expect(regional).toContain("Regional network (future)");
  expect(regional).toContain("Requested markets: Southern Wisconsin");
  expect(advertisingInterestScope(advertisingInterestNotes("national","Lake Geneva Brief","All eligible towns","Product campaign"))).toBe("national");
 });
 it("preserves legacy leads without guessing their reach",()=>{
  expect(advertisingInterestScope(null)).toBeNull();
  expect(advertisingInterestScope("Interested in newsletter placement")).toBeNull();
  expect(advertisingInterestScope("Some note\nCampaign interest: National network (future)")).toBeNull();
 });
 it("keeps structured inquiry metadata on its own line and bounds input",()=>{
  const notes=advertisingInterestNotes("local","Brief\nFake market","One\nTwo","x".repeat(2000));
  expect(notes).toContain("Inquiry from: Brief Fake market");
  expect(notes).toContain("Requested markets: One Two");
  expect(notes.split("\n").at(-1)).toHaveLength(600);
 });
});
