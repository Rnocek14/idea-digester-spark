import {describe,it,expect} from "vitest";
import {businessService,businessInquiryNotes,inquiryService} from "./businessServiceInterest";
import {advertisingInterestScope} from "./advertisingInterest";
describe("business service intake",()=>{
 it("routes advertising and agency interest separately",()=>{
  expect(inquiryService(businessInquiryNotes("advertising","Lake Geneva Brief","national","Future markets","Product promotion"))).toBe("advertising");
  const website=businessInquiryNotes("website","Lake Geneva Brief","national","Ignored markets","New site");
  expect(inquiryService(website)).toBe("website");
  expect(website).not.toContain("National");expect(website).not.toContain("Ignored markets");
  expect(advertisingInterestScope(website)).toBeNull();
  expect(inquiryService(businessInquiryNotes("marketing","Town Brief","local","","Social posts"))).toBe("marketing");
  expect(inquiryService(businessInquiryNotes("both","Town Brief","local","","Website and social"))).toBe("both");
 });
 it("keeps legacy and invalid records unknown, and bounds text",()=>{
  expect(businessService("website")).toBe("website");expect(businessService("invented")).toBeNull();
  expect(inquiryService("Old lead notes")).toBeNull();
  expect(businessInquiryNotes("advertising","x".repeat(200),"national","x".repeat(250),"x".repeat(600)).length).toBeLessThanOrEqual(1000);
  expect(businessInquiryNotes("website","Town\nOther","local","","x".repeat(2000))).toContain("Inquiry from: Town Other");
 });
});
