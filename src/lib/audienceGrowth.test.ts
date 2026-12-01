import {describe,it,expect} from "vitest";
import { normalizedEmail } from "./subscribeBrief";
import { validReferral } from "./referralTracking";
import { publicShareUrl } from "./shareBrief";
describe("audience growth helpers",()=>{
  it("normalizes email and rejects malformed inputs",()=>{
    expect(normalizedEmail("  Reader@Example.COM ")).toBe("reader@example.com");
    for(const value of ["reader","reader@example","a@b@c.com","bad email@example.com",""])expect(normalizedEmail(value)).toBeNull();
  });
  it("stores only bounded campaign codes",()=>{
    expect(validReferral("local-partner_1")).toBe("local-partner_1");
    expect(validReferral("https://other.example/path")).toBeNull();
    expect(validReferral("a".repeat(65))).toBeNull();
  });
  it("strips private query data from public share links",()=>{
    expect(publicShareUrl("/guides?email=reader@example.com#test","https://lakegenevabrief.com")).toBe("https://lakegenevabrief.com/guides");
    expect(()=>publicShareUrl("https://other.example","https://lakegenevabrief.com")).toThrow();
  });
});
