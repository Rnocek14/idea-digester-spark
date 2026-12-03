import {describe,it,expect} from "vitest";
import {emptyConcept,normalizeConcept,conceptProblems,renderWebsiteConcept,conceptFilename,conceptHandoff,CONCEPT_STYLES,validConceptPhoto} from "./agencyWebsiteConcept";
const fixture={...emptyConcept("Example & Co"),area:"Example town",headline:"Care for your home, locally.",intro:"We provide reviewed home maintenance services.",services:[{title:"Maintenance",description:"Routine maintenance for local homes."}],email:"hello@example.test",phone:""};
describe("private website concepts",()=>{
 it("requires meaningful verified content and contact",()=>{
  expect(conceptProblems(emptyConcept("Example"))).not.toHaveLength(0);
  expect(conceptProblems(fixture)).toEqual([]);
  expect(()=>renderWebsiteConcept({...fixture,email:""})).toThrow();
  expect(()=>renderWebsiteConcept({...fixture,services:[{title:"Unfinished",description:""}]})).toThrow();
 });
 it("exports responsive standalone HTML containing only supplied facts",()=>{
  for(const style of Object.keys(CONCEPT_STYLES) as (keyof typeof CONCEPT_STYLES)[]){
   const html=renderWebsiteConcept({...fixture,style});
   const doc=new DOMParser().parseFromString(html,"text/html");
   expect(doc.querySelector("h1")?.textContent).toBe(fixture.headline);
   expect(doc.querySelector(".brand")?.textContent).toBe(fixture.name);
   expect(doc.querySelectorAll(".service")).toHaveLength(1);
   expect(doc.querySelector('a[href="mailto:hello@example.test"]')).not.toBeNull();
   expect(doc.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex,nofollow");
   expect(html).toContain("@media(max-width:720px)");
   expect(doc.querySelectorAll("script,form,iframe,link,img")).toHaveLength(0);
   expect(html).not.toMatch(/testimonial|five.star|award.winning/i);
  }
 });
 it("escapes arbitrary content and rejects remote images and unsafe contacts",()=>{
  const html=renderWebsiteConcept({...fixture,headline:'<img src=x onerror="alert(1)">',intro:"A factual description with <script>unsafe text</script>."});
  const doc=new DOMParser().parseFromString(html,"text/html");
  expect(doc.querySelectorAll("script,img")).toHaveLength(0);
  expect(doc.querySelector("h1")?.textContent).toContain("<img");
  expect(()=>renderWebsiteConcept({...fixture,email:"javascript:alert(1)"})).toThrow();
  expect(()=>normalizeConcept({...fixture,photo:"https://example.test/photo.jpg"})).toThrow();
  expect(validConceptPhoto("data:image/svg+xml;base64,AAAA")).toBe(false);
  expect(()=>normalizeConcept({...fixture,style:"__proto__"})).toThrow();
 });
 it("round-trips editable drafts and omits image bytes from handoff",()=>{
  const draft=normalizeConcept(JSON.parse(JSON.stringify({...fixture,photo:"data:image/png;base64,AAAA",photoAlt:"Approved photo"})));
  expect(draft.name).toBe(fixture.name);
  expect(conceptHandoff(draft)).not.toContain("base64");
  expect(conceptFilename("Café & Co","json")).toBe("cafe-co-private-concept.json");
  expect(()=>normalizeConcept({...fixture,version:2})).toThrow();
 });
});
