import {describe,it,expect} from "vitest";
import {noticeRequest,parseNoticeRequest,noticeSlug,noticeTypeFromSlug,isCurrentNotice} from "./neighborhoodNotices";
const id="11111111-1111-4111-8111-111111111111",now=new Date("2026-12-02T12:00:00Z");
describe("moderated neighborhood notices",()=>{
 it("only accepts recognized notice request types",()=>{
  expect(parseNoticeRequest(noticeRequest("lost-found","A public notice idea")!)).toEqual({kind:"lost-found",body:"A public notice idea"});
  expect(parseNoticeRequest("A private tip")).toBeNull();expect(noticeRequest("unknown","x")).toBeNull();
 });
 it("only shows recognized posts in the 14-day publication window",()=>{
  const slug=noticeSlug("fundraiser",id);expect(noticeTypeFromSlug(slug)?.key).toBe("fundraiser");
  expect(isCurrentNotice({slug,published_at:"2026-12-01T12:00:00Z"},now)).toBe(true);
  expect(isCurrentNotice({slug,published_at:"2026-11-18T12:00:00Z"},now)).toBe(false);
  expect(isCurrentNotice({slug,published_at:"2026-12-03T12:00:00Z"},now)).toBe(false);
  expect(isCurrentNotice({slug:"ordinary-post",published_at:now.toISOString()},now)).toBe(false);
 });
});
