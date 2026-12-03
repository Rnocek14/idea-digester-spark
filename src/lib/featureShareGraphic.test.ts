import {describe,it,expect} from "vitest";
import {FEATURE_FORMATS,featureFilename,featureLines,featureCaption,cleanGraphicText} from "./featureShareGraphic";
describe("feature sharing",()=>{
 it("exports feed, portrait and story sizes",()=>{
  expect(Object.values(FEATURE_FORMATS).map(x=>[x.width,x.height])).toEqual([[1080,1080],[1080,1350],[1080,1920]]);
 });
 it("wraps text and long unbroken names within the measured width",()=>{
  expect(featureLines("A local business on Main Street",s=>s.length,12)).toEqual(["A local","business on","Main Street"]);
  expect(featureLines("AReallyLongName",s=>s.length,5).every(x=>x.length<=5)).toBe(true);
  expect(cleanGraphicText("Name \n\t Here")).toBe("Name Here");
 });
 it("uses safe filenames and captions without inventing accolades",()=>{
  expect(featureFilename("Café / Bar","portrait")).toBe("brief-cafe-bar-portrait.png");
  expect(featureFilename("!!!","story")).toBe("brief-local-feature-story.png");
  const text=featureCaption({subject:"A shop",headline:"A local story",siteName:"Lake Geneva Brief",siteDomain:"lakegenevabrief.com",cityName:"Lake Geneva",motif:"lake",section:"Main Street"},"https://lakegenevabrief.com/businesses?story=123");
  expect(text).toBe("A local story — A shop. Read the feature in Lake Geneva Brief: https://lakegenevabrief.com/businesses?story=123");
 });
});
