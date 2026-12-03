// Private, static service-business concept. No invented business claims,
// scripts, remote assets, forms, analytics, or publication.
export const CONCEPT_STYLES={
  heritage:{label:"Heritage",ink:"#273a33",paper:"#f7f3eb",accent:"#345746",soft:"#e3e8dd",dark:"#1c3028",font:"Georgia,serif"},
  modern:{label:"Modern",ink:"#172b3a",paper:"#f4f7f8",accent:"#244e65",soft:"#e2edf0",dark:"#142e3e",font:"Arial,sans-serif"},
  studio:{label:"Studio",ink:"#382b2b",paper:"#fcf5ef",accent:"#794936",soft:"#f1e3d7",dark:"#3e2c27",font:"Georgia,serif"},
} as const;
export type ConceptStyle=keyof typeof CONCEPT_STYLES;
export type ConceptService={title:string;description:string};
export type WebsiteConcept={version:1;name:string;area:string;headline:string;intro:string;about:string;services:ConceptService[];email:string;phone:string;style:ConceptStyle;photo:string;photoAlt:string};
const LIMITS={name:120,area:120,headline:140,intro:500,about:1000,email:254,phone:40,photoAlt:180} as const;
export const MAX_IMAGE_BYTES=2*1024*1024;
export const MAX_CONCEPT_FILE=3*1024*1024;
export function emptyConcept(name:string):WebsiteConcept{return {version:1,name:name.slice(0,120),area:"",headline:"",intro:"",about:"",services:[{title:"",description:""},{title:"",description:""},{title:"",description:""}],email:"",phone:"",style:"heritage",photo:"",photoAlt:""}}
function clean(s:unknown,max:number){return typeof s==="string"?s.replace(/\u0000/g,"").trim().slice(0,max):""}
export function validConceptPhoto(value:unknown):value is string{
 return typeof value==="string"&&value.length<=Math.ceil(MAX_IMAGE_BYTES/3)*4+50&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
}
export function normalizeConcept(value:unknown):WebsiteConcept{
 if(!value||typeof value!=="object"||Array.isArray(value))throw Error("Invalid concept file.");
 const v=value as Record<string,unknown>;
 if(v['version']!==1||!Array.isArray(v['services'])||v['services'].length>6)throw Error("Unsupported concept format.");
 const fields=Object.fromEntries(Object.entries(LIMITS).map(([k,max])=>[k,clean(v[k],max)])) as Pick<WebsiteConcept,keyof typeof LIMITS>;
 if(typeof v['style']!=="string"||!Object.hasOwn(CONCEPT_STYLES,v['style']))throw Error("Unknown design style.");
 if(v['photo']&&!validConceptPhoto(v['photo']))throw Error("Only embedded JPEG, PNG or WebP photos under 2 MB are supported.");
 return {version:1,...fields,style:v['style'] as ConceptStyle,photo:typeof v['photo']==="string"?v['photo']:"",services:v['services'].map(s=>{const row=s&&typeof s==="object"?s as Record<string,unknown>:{};return {title:clean(row['title'],100),description:clean(row['description'],400)}})};
}
export function conceptProblems(v:WebsiteConcept):string[]{
 const out:string[]=[];
 if(!v.name.trim())out.push("Enter the verified business name.");
 if(!v.area.trim())out.push("Enter the verified service area or location.");
 if(v.headline.trim().length<8||v.intro.trim().length<15)out.push("Add a meaningful headline and factual introduction.");
 if(!v.services.some(s=>s.title.trim()&&s.description.trim().length>=10))out.push("Add at least one real service and its description.");
 if(v.services.some(s=>!!s.title.trim()!==!!s.description.trim()||(s.description.trim().length>0&&s.description.trim().length<10)))out.push("Complete each service or leave both fields blank.");
 if(v.email&&!/^[A-Za-z0-9.!#$%&'*+/=?^_{}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(v.email))out.push("Use a valid public contact email.");
 if(v.phone&&(!/^[+0-9(). \-]+$/.test(v.phone)||v.phone.replace(/\D/g,"").length<7||v.phone.replace(/\D/g,"").length>15))out.push("Use a valid public telephone number.");
 if(!v.email&&!v.phone)out.push("Add at least one verified public contact method.");
 if(v.photo&&(!validConceptPhoto(v.photo)||v.photoAlt.trim().length<3))out.push("Use an approved local photo and descriptive alt text.");
 return out;
}
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
export function conceptFilename(name:string,extension:"html"|"json"="html"){
 const slug=name.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60);
 return (slug||"business")+"-private-concept."+extension;
}
export function conceptHandoff(input:WebsiteConcept){
 const v=normalizeConcept(input);
 return ["Private local service website concept", "Business: "+v.name,"Service area: "+v.area,"Design direction: "+CONCEPT_STYLES[v.style].label,"Headline: "+v.headline,"Introduction: "+v.intro,...v.services.filter(s=>s.title).map(s=>"Service: "+s.title+" — "+s.description),...(v.about?["About: "+v.about]:[]),...(v.email?["Public email: "+v.email]:[]),...(v.phone?["Public telephone: "+v.phone]:[]),"Photo: "+(v.photo?"Approved local file; alt: "+v.photoAlt:"No photo supplied"),"Review the supplied facts and authorized assets; private concept only. No publishing or external actions."].join("\n");
}
export function renderWebsiteConcept(input:WebsiteConcept):string{
 const v=normalizeConcept(input),problems=conceptProblems(v);
 if(problems.length)throw Error(problems.join(" "));
 const c=CONCEPT_STYLES[v.style],services=v.services.filter(s=>s.title);
 const contact=[v.email?'<a class="contact-link" href="mailto:'+esc(v.email)+'">'+esc(v.email)+'</a>':"",v.phone?'<a class="contact-link" href="tel:'+esc(v.phone.replace(/[^+\d]/g,""))+'">'+esc(v.phone)+'</a>':""].join("");
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; base-uri \'none\'; form-action \'none\'"><title>'+esc(v.name)+' | Private concept</title><style>'+
 ':root{--ink:'+c.ink+';--paper:'+c.paper+';--accent:'+c.accent+';--soft:'+c.soft+';--dark:'+c.dark+';--display:'+c.font+'}'+
 '*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.65 Arial,sans-serif;overflow-wrap:anywhere}a{color:inherit}a:focus-visible{outline:3px solid #ab793a;outline-offset:4px}img{display:block;width:100%;height:100%;object-fit:cover}h1,h2,h3,p{margin:0}h1,h2{font-family:var(--display);font-weight:500;letter-spacing:-.035em;line-height:1.05}h1{font-size:clamp(2.5rem,5.8vw,5.2rem)}h2{font-size:clamp(2rem,4vw,3.6rem)}h3{font-size:1.35rem;line-height:1.2}p{max-width:60ch}.wrap{max-width:1240px;margin:0 auto;padding-inline:clamp(20px,5vw,70px)}.top{display:flex;align-items:center;justify-content:space-between;gap:20px;padding-block:22px}.brand{font-family:var(--display);font-size:1.35rem;line-height:1.2;font-weight:700;max-width:68%}.nav{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.nav a{display:inline-flex;align-items:center;min-height:44px;font-size:.88rem;text-decoration:none}.eyebrow{font-size:.75rem;letter-spacing:.15em;text-transform:uppercase;font-weight:700}.hero{padding-block:clamp(35px,7vw,100px);display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:clamp(24px,5vw,70px);align-items:center}.hero-copy{display:grid;gap:24px;align-content:center}.hero-copy p{font-size:clamp(1rem,1.8vw,1.2rem)}.cta{display:inline-flex;justify-content:center;align-items:center;min-height:48px;width:fit-content;max-width:100%;padding:12px 24px;border-radius:3px;background:var(--accent);color:white;font-weight:700;text-decoration:none}.visual{aspect-ratio:4/4.5;min-width:0;overflow:hidden;border-radius:4px;background:var(--soft);position:relative}.visual img{position:absolute;inset:0}.hero.no-photo{grid-template-columns:1fr;max-width:1040px}.hero.no-photo .hero-copy{max-width:920px}.rule{border-top:1px solid color-mix(in srgb,var(--ink) 22%,transparent)}.section{padding-block:clamp(40px,7vw,90px)}.section-heading{display:flex;align-items:end;justify-content:space-between;gap:24px;margin-bottom:28px}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}.service{padding:28px;border-top:2px solid var(--accent);background:var(--soft);display:grid;gap:14px;align-content:start}.number{font-size:.82rem;font-weight:700;color:var(--accent);letter-spacing:.1em}.about{display:grid;grid-template-columns:1fr 1fr;gap:30px;align-items:start}.contact{background:var(--dark);color:white;padding-block:clamp(40px,7vw,90px)}.contact-inner{display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:center}.contact-links{display:grid;gap:8px}.contact-link{display:flex;align-items:center;min-height:48px;padding-block:9px;border-bottom:1px solid #ffffff55;font-size:1.1rem}.footer{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;padding-block:22px;font-size:.82rem}.draft{font-size:.75rem;letter-spacing:.07em;text-align:center;padding:8px 16px;background:var(--soft)}'+
 '@media(max-width:720px){.top{align-items:start;gap:8px}.brand{font-size:1.15rem}.nav{gap:10px}.nav .desktop{display:none}.hero,.about,.contact-inner{grid-template-columns:1fr}.hero{padding-block:35px}.hero-copy{gap:18px}.visual{aspect-ratio:5/4}.grid{grid-template-columns:1fr}.service{padding:22px}.section-heading{display:block}.section-heading .eyebrow{margin-bottom:10px}.footer{flex-direction:column;gap:4px}}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}'+
 '</style></head><body><div class="draft">PRIVATE DESIGN CONCEPT · NOT PUBLISHED</div><header class="wrap top"><div class="brand">'+esc(v.name)+'</div><nav class="nav" aria-label="Website navigation"><a class="desktop" href="#services">Services</a>'+(v.about?'<a class="desktop" href="#about">About</a>':'')+'<a href="#contact">Contact</a></nav></header><main><section class="wrap hero'+(v.photo?'':' no-photo')+'"><div class="hero-copy"><p class="eyebrow">'+esc(v.area)+'</p><h1>'+esc(v.headline)+'</h1><p>'+esc(v.intro)+'</p><a class="cta" href="#contact">Get in touch <span aria-hidden="true">&nbsp;↗</span></a></div>'+(v.photo?'<div class="visual"><img src="'+esc(v.photo)+'" alt="'+esc(v.photoAlt)+'"></div>':'')+'</section><section id="services" class="wrap section rule"><div class="section-heading"><p class="eyebrow">What we do</p><h2>Our services</h2></div><div class="grid">'+services.map((s,i)=>'<article class="service"><span class="number" aria-hidden="true">'+String(i+1).padStart(2,"0")+'</span><h3>'+esc(s.title)+'</h3><p>'+esc(s.description)+'</p></article>').join("")+'</div></section>'+(v.about?'<section id="about" class="wrap section rule about"><h2>About '+esc(v.name)+'</h2><p>'+esc(v.about)+'</p></section>':'')+'<section id="contact" class="contact"><div class="wrap contact-inner"><div><p class="eyebrow">'+esc(v.area)+'</p><h2>Let’s talk.</h2></div><div class="contact-links">'+contact+'</div></div></section></main><footer class="wrap footer"><span>'+esc(v.name)+'</span><span>Private concept · verify before launch</span></footer></body></html>';
}
