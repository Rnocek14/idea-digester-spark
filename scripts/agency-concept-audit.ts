import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
import {join} from "node:path";
import {emptyConcept,renderWebsiteConcept,CONCEPT_STYLES,type ConceptStyle} from "../src/lib/agencyWebsiteConcept";
const fixture={...emptyConcept("Example Home & Garden"),area:"Example town and nearby communities",headline:"A little more care for the place you call home.",intro:"A fictional service-business concept for testing layout. All content in this example is illustrative.",services:[{title:"Home maintenance",description:"Routine property maintenance and small home projects."},{title:"Garden care",description:"Seasonal planting, cleanup and garden maintenance."},{title:"Outdoor projects",description:"Planned improvements to existing outdoor spaces."}],about:"An example layout for a local service business. This fixture is not a real company or an offer of services.",email:"hello@example.test",phone:""};
async function main(){
 const browser=await chromium.launch({args:["--no-sandbox","--disable-dev-shm-usage"]});
 const dir=process.env["BRIEF_SCREENSHOT_DIR"];
 if(dir)await mkdir(dir,{recursive:true});
 try{
  for(const width of [360,390,1440]){
   const page=await browser.newPage({viewport:{width,height:width>800?1000:844}});
   let networkRequests=0;await page.route("http**",route=>{networkRequests++;return route.abort()});
   for(const style of Object.keys(CONCEPT_STYLES) as ConceptStyle[]){
    await page.setContent(renderWebsiteConcept({...fixture,style}),{waitUntil:"load"});
    if(await page.locator("h1").count()!==1)throw Error("Missing unique H1");
    const result=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth,columns:getComputedStyle(document.querySelector(".grid")!).gridTemplateColumns.split(" ").length,links:[...document.querySelectorAll('a[href^="#"]')].every(a=>!!document.getElementById(a.getAttribute("href")!.slice(1)))}));
    if(result.width>width+1||!result.links||result.columns!==(width<=720?1:3))throw Error("Layout or navigation failed "+JSON.stringify({style,width,result}));
    await page.getByRole("link",{name:/Get in touch/}).click();
    await page.waitForFunction(()=>location.hash==="#contact");
    if(await page.locator('a[href="mailto:hello@example.test"]').count()!==1)throw Error("Missing public contact");
    await page.evaluate(()=>{window.scrollTo({top:0,behavior:"instant"})});
    if(dir)await page.screenshot({path:join(dir,"agency-"+style+"-"+width+".png"),fullPage:true,animations:"disabled"});
    console.log("Agency concept",style,width,"passed");
   }
   if(networkRequests)throw Error("Private HTML attempted network requests");
   await page.close();
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
