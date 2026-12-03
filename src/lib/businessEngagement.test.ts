import {describe,it,expect} from "vitest";
import {moneyCents,nextStages,termsLocked,evidenceLocked,stageProblem,proposalText,buildPrompt,editableFields,type Engagement} from "./businessEngagement";
const fixture:Engagement={lead_id:"fixture",service:"website",stage:"qualifying",goal:"Improve mobile conversion",scope:"Five verified responsive pages and contact form",setup_fee_cents:100000,monthly_fee_cents:14900,agreement_reference:"",build_brief:"",preview_reference:"",qa_summary:"",client_approval_reference:"",delivery_reference:"",next_action:"",next_due_date:null,revision:1,created_at:"",updated_at:""};
describe("agency workbench",()=>{
 it("handles exact cents, explicit zero and no inferred prices",()=>{
  expect(moneyCents("149.99")).toBe(14999);expect(moneyCents("0")).toBe(0);expect(moneyCents("")).toBeNull();
  for(const s of ["-1","12.999","1e3","1000000.01","NaN"])expect(()=>moneyCents(s)).toThrow();
 });
 it("prevents stage skipping and protects agreement and review versions",()=>{
  expect(nextStages("qualifying")).toEqual(["proposal","cancelled"]);expect(nextStages("review")).toEqual(["production","delivered","cancelled"]);expect(nextStages("delivered")).toEqual([]);
  expect(termsLocked("proposal")).toBe(false);expect(termsLocked("agreed")).toBe(true);expect(evidenceLocked("production")).toBe(false);expect(evidenceLocked("review")).toBe(true);
 });
 it("requires explicit evidence throughout the workflow",()=>{
  expect(stageProblem(fixture,"proposal")).toBeNull();expect(stageProblem({...fixture,monthly_fee_cents:null},"proposal")).toBeTruthy();expect(stageProblem(fixture,"agreed")).toBeTruthy();
  const agreed={...fixture,agreement_reference:"Client signed scope v1"};
  expect(stageProblem(agreed,"production")).toBeTruthy();
  const production={...agreed,build_brief:"Build the approved five pages with real facts"};
  expect(stageProblem(production,"review")).toBeTruthy();
  const review={...production,preview_reference:"Private preview v1",qa_summary:"Mobile, form and content reviewed"};
  expect(stageProblem(review,"delivered")).toBeTruthy();
  expect(stageProblem({...review,client_approval_reference:"Approval email v1",delivery_reference:"Deployment verification v1"},"delivered")).toBeNull();
 });
 it("drafts scope and price without claiming an agreement or invoice",()=>{
  const text=proposalText("Example business",fixture);expect(text).toContain("$1000.00");expect(text).toContain("$149.00");expect(text).toContain("no work, payment or agreement is authorized");
 });
 it("omits agreement evidence and prohibits external actions in production instructions",()=>{
  expect(()=>buildPrompt("Fixture",fixture)).toThrow();
  const prompt=buildPrompt("Fixture",{...fixture,stage:"agreed",build_brief:"Verified facts for this project",agreement_reference:"private agreement ref",client_approval_reference:"private email"});
  expect(prompt).toContain("Do not deploy, publish");expect(prompt).toContain("Verified facts");expect(prompt).not.toContain("private agreement ref");expect(prompt).not.toContain("private email");
  expect(editableFields(fixture)).not.toHaveProperty("lead_id");expect(editableFields(fixture)).not.toHaveProperty("revision");
 });
});
