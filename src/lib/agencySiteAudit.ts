// Only public website URLs are sent to the fixed Google PageSpeed endpoint.
// Reports are lab snapshots, not a certification, diagnosis or business rating.
export const AUDIT_CATEGORIES=["performance","accessibility","best-practices","seo"] as const;
export type AuditCategory=typeof AUDIT_CATEGORIES[number];
export type AuditDevice="mobile"|"desktop";
type Obj=Record<string,unknown>;
const object=(value:unknown):Obj=>value&&typeof value==="object"&&!Array.isArray(value)?value as Obj:{};
const text=(v:unknown,max=200)=>typeof v==="string"?v.replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,max):"";
const number=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)?v:null;
export function publicAuditUrl(raw:string):string{
 let u:URL;try{u=new URL(raw.trim())}catch{throw Error("Enter a complete public HTTPS website address.")}
 const host=u.hostname.toLowerCase().replace(/\.$/,"");
 if(u.protocol!=="https:"||u.username||u.password||u.port||u.search||u.hash||!host.includes(".")||/^\d|:|\[|\]/.test(host)||/\.(local|localhost|internal|test|invalid|example|onion)$/.test(host)||host==="localhost")throw Error("Use a public HTTPS page without credentials, ports, query strings, fragments or private addresses.");
 if(u.href.length>300)throw Error("Website address is too long.");
 return u.href;
}
export function pageSpeedRequest(url:string,device:AuditDevice){
 const u=new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
 u.searchParams.set("url",publicAuditUrl(url));u.searchParams.set("strategy",device);
 for(const c of AUDIT_CATEGORIES)u.searchParams.append("category",c);
 return u.toString();
}
const AUDITS={
 "largest-contentful-paint":{label:"Largest contentful paint",unit:"ms",advice:"Prioritize the hero content and optimize its image delivery."},
 "first-contentful-paint":{label:"First contentful paint",unit:"ms",advice:"Reduce blocking resources and prioritize first visible content."},
 "total-blocking-time":{label:"Total blocking time",unit:"ms",advice:"Reduce nonessential scripts and interaction delays."},
 "cumulative-layout-shift":{label:"Cumulative layout shift",unit:"",advice:"Reserve image and component dimensions to avoid shifting layouts."},
 "speed-index":{label:"Speed index",unit:"ms",advice:"Prioritize the first screen and defer nonessential content."},
 "color-contrast":{label:"Color contrast",unit:"",advice:"Review text and control contrast against their backgrounds."},
 "image-alt":{label:"Image text alternatives",unit:"",advice:"Review meaningful images and add appropriate alternative text."},
 "button-name":{label:"Accessible button names",unit:"",advice:"Give every actionable button an accessible name."},
 "link-name":{label:"Descriptive link names",unit:"",advice:"Make each link's purpose clear to keyboard and assistive technology users."},
 "label":{label:"Form input labels",unit:"",advice:"Associate visible labels with form fields."},
 "document-title":{label:"Page title",unit:"",advice:"Write a specific, accurate title for the page."},
 "meta-description":{label:"Meta description",unit:"",advice:"Write a concise, factual search description."},
 "viewport":{label:"Mobile viewport",unit:"",advice:"Review responsive behavior and viewport configuration."},
 "is-crawlable":{label:"Crawlability",unit:"",advice:"Verify intended public pages are indexable; keep private previews excluded."},
 "uses-https":{label:"HTTPS",unit:"",advice:"Verify secure public hosting and eliminate mixed content."},
} as const;
export type AuditFinding={id:string;label:string;score:number;value:string|null;advice:string};
export type SiteAudit={requestedUrl:string;finalUrl:string;redirected:boolean;crossHost:boolean;device:AuditDevice|"unknown";timestamp:string|null;version:string|null;scores:Record<AuditCategory,number|null>;findings:AuditFinding[];metrics:Record<string,string>;warnings:number};
function score(value:unknown){const n=number(value);return n!==null&&n>=0&&n<=1?Math.round(n*100):null}
function host(url:string){return new URL(url).hostname.toLowerCase().replace(/^www\./,"")}
export function parseSiteAudit(value:unknown,expectedUrl?:string):SiteAudit{
 const root=object(value),lhr=object(root["lighthouseResult"]||value);
 if(lhr["runtimeError"])throw Error("Lighthouse reported a failed run. No score is assumed.");
 const requestedUrl=publicAuditUrl(text(lhr["requestedUrl"],300)),finalUrl=publicAuditUrl(text(lhr["finalDisplayedUrl"]||lhr["finalUrl"],300));
 if(expectedUrl&&publicAuditUrl(expectedUrl)!==requestedUrl)throw Error("The report is for a different requested page. Verify the URL before importing.");
 const categories=object(lhr["categories"]),audits=object(lhr["audits"]);
 const scores=Object.fromEntries(AUDIT_CATEGORIES.map(k=>[k,score(object(categories[k])["score"])])) as SiteAudit["scores"];
 if(Object.values(scores).every(s=>s===null))throw Error("The report has no valid Lighthouse category scores.");
 const cfg=object(lhr["configSettings"]),form=cfg["formFactor"]||cfg["emulatedFormFactor"];
 const device=form==="mobile"||form==="desktop"?form:"unknown";
 const stamp=text(lhr["fetchTime"]||root["analysisUTCTimestamp"],60);
 const timestamp=Number.isFinite(Date.parse(stamp))?new Date(stamp).toISOString():null;
 const findings:AuditFinding[]=[],metrics:Record<string,string>={};
 for(const [id,definition] of Object.entries(AUDITS)){
  const a=object(audits[id]),mode=a["scoreDisplayMode"],s=score(a["score"]),n=number(a["numericValue"]);
  if(mode==="error"||mode==="manual"||mode==="notApplicable"||mode==="not_applicable")continue;
  const metric=definition.unit!==""||id==="cumulative-layout-shift";
  const value=metric&&n!==null&&n>=0?(definition.unit==="ms"?Math.round(n)+" ms":n.toFixed(3)):null;
  if(value!==null)metrics[definition.label]=value;
  if(s!==null&&s<90)findings.push({id,label:definition.label,score:s,value,advice:definition.advice});
 }
 return {requestedUrl,finalUrl,redirected:requestedUrl!==finalUrl,crossHost:host(requestedUrl)!==host(finalUrl),device,timestamp,version:text(lhr["lighthouseVersion"],30)||null,scores,findings:findings.sort((a,b)=>a.score-b.score),metrics,warnings:Array.isArray(lhr["runWarnings"])?lhr["runWarnings"].length:0};
}
export async function runSiteAudit(raw:string,device:AuditDevice,signal?:AbortSignal,fetcher:typeof fetch=fetch){
 const url=publicAuditUrl(raw),request=pageSpeedRequest(url,device);
 const response=await fetcher(request,{method:"GET",credentials:"omit",referrerPolicy:"no-referrer",signal});
 if(!response.ok)throw Error(response.status===429?"PageSpeed is rate-limited. Import a Lighthouse report instead.":"PageSpeed returned HTTP "+response.status+". No audit was recorded.");
 const body=await response.text();
 if(body.length>20000000)throw Error("Audit report exceeds the supported size.");
 return parseSiteAudit(JSON.parse(body),url);
}
export const CREATIVE_VERTICALS={
 service:{label:"Home & local services",goal:"Qualified service inquiries",layout:"Job-focused hero, service-area clarity, categorized services, verified project gallery, direct contact.",assets:"Real completed work, tools or team photos, with permission.",review:"Verify service boundaries, public contacts, licensing claims and response times."},
 hospitality:{label:"Restaurants & hospitality",goal:"Visits, reservations or direct inquiries",layout:"Atmosphere-led photography, clear location, verified menu or offerings, hours and an appropriate reservation or contact path.",assets:"Actual dishes, interior and exterior photos. Do not fabricate food or views.",review:"Verify hours, menu, prices, dietary claims, availability and booking links."},
 retail:{label:"Retail & specialty shops",goal:"Store visits or product discovery",layout:"Editorial product collections, real storefront, category navigation, visiting information and clear purchase path if available.",assets:"Real product, maker and storefront photography; respect product marks.",review:"Verify stock, prices, shipping, returns and checkout capabilities."},
 professional:{label:"Professional services",goal:"Relevant consultation inquiries",layout:"Clear expertise and service areas, readable explanation of process, verified team credentials, direct consultation path.",assets:"Authorized portraits and real office photography, not invented staff.",review:"Verify credentials and regulated claims; no outcome guarantees."},
 creative:{label:"Artists & creative studios",goal:"Portfolio discovery and project inquiries",layout:"Gallery-first experience, expressive typography, selected work and process, restrained motion and clear contact.",assets:"Artist-approved portfolio and process imagery with rights; preserve authorship.",review:"Verify authorship, commissions, availability and accessibility with reduced motion."},
} as const;
export type CreativeVertical=keyof typeof CREATIVE_VERTICALS;
export function creativeDirection(input:{name:string;vertical:CreativeVertical;goal:string;facts:string;direction:string;audit?:SiteAudit|null}){
 const profile=CREATIVE_VERTICALS[input.vertical],a=input.audit;
 const clean=(s:string,max:number)=>text(s,max);
 if(clean(input.name,120).length<2||clean(input.facts,2200).length<15)throw Error("Supply the reviewed business identity and verified facts first.");
 const auditLines=a?[ "Measured audit snapshot: "+a.finalUrl+" · "+a.device+" · "+(a.timestamp||"date not supplied"),"Lighthouse lab scores: "+AUDIT_CATEGORIES.map(c=>c+" "+(a.scores[c]===null?"not measured":a.scores[c]+"/100")).join(", "),...(a.crossHost?["Redirected to another hostname: confirm business identity before relying on this audit."]:[]),...a.findings.slice(0,6).map(f=>f.label+": "+f.score+"/100"+(f.value?" ("+f.value+")":"")+" — "+f.advice),"The audit does not establish design quality, sales performance, factual accuracy or legal compliance."]:["No measured audit supplied. Do not invent scores or deficiencies."];
 return ["PRIVATE CREATIVE DIRECTION — "+clean(input.name,120),"Industry: "+profile.label,"Primary objective: "+(clean(input.goal,300)||profile.goal),"Verified public facts: "+clean(input.facts,2200),"Brand direction: "+(clean(input.direction,400)||"Develop a distinctive direction from the supplied business identity; avoid generic stock aesthetics."),"Recommended information architecture: "+profile.layout,"Creative assets: "+profile.assets,"Higgsfield / image or motion brief: develop a distinctive hero concept using authorized references, real product/service details and the chosen brand direction. Draft visual ideas only; no fabricated proof, staff, products, customer scenes presented as real, or invented offers. Supply a still fallback and honor reduced motion. Request separate approval before paid generation or publication.","Review requirements: "+profile.review,...auditLines,"Build an isolated preview and test real mobile, keyboard, links, contact flow, content, performance and rights. Do not publish, purchase, contact prospects, provision domains or connect accounts."].join("\n");
}
