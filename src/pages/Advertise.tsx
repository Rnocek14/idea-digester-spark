import {useState,useEffect} from "react";
import {useMutation} from "@tanstack/react-query";
import {supabase} from "@/integrations/supabase/client";
import {Input} from "@/components/ui/input";
import {Textarea} from "@/components/ui/textarea";
import PageShell from "@/components/PageShell";
import {PageMeta} from "@/components/PageMeta";
import {Link,useSearchParams} from "@/lib/router-compat";
import {useCityConfig} from "@/hooks/useCityConfig";
import {AD_REACH,AD_REACH_LABELS,type AdReach} from "@/lib/advertisingInterest";
import {BUSINESS_SERVICES,BUSINESS_SERVICE_LABELS,businessService,businessInquiryNotes,type BusinessService} from "@/lib/businessServiceInterest";
import {z} from "zod";
const leadSchema=z.object({
 businessName:z.string().trim().min(1,"Business name is required").max(100),
 contactName:z.string().trim().min(1,"Contact name is required").max(100),
 email:z.string().trim().email("Enter a valid email address").max(255),
 phone:z.string().trim().max(20),
 website:z.string().trim().max(255),
 service:z.enum(BUSINESS_SERVICES),
 reach:z.enum(AD_REACH),
 markets:z.string().trim().max(250),
 notes:z.string().trim().max(600)
});
const initial={businessName:"",contactName:"",email:"",phone:"",website:"",service:"advertising" as BusinessService,reach:"local" as AdReach,markets:"",notes:""};
const scopes:Record<AdReach,{title:string;description:string}>={
 local:{title:"Advertise locally",description:"Connect with readers in one community through clearly labeled website or directory placements. Ask about availability."},
 regional:{title:"Reach multiple towns",description:"Register interest in future campaigns across selected neighboring editions, when they are ready."},
 national:{title:"Reach the network",description:"Register interest in future multi-market campaigns for products and brands. Nationwide delivery is not available yet."}
};
export default function Advertise(){
 const city=useCityConfig(),[params]=useSearchParams(),requested=businessService(params.get("service")),[form,setForm]=useState(initial),[errors,setErrors]=useState<Record<string,string>>({}),[ready,setReady]=useState(false),[submitted,setSubmitted]=useState(false);
 useEffect(()=>setReady(true),[]);
 useEffect(()=>{if(requested)setForm(old=>({...old,service:requested,markets:""}))},[requested]);
 const inquiry=useMutation({
  mutationFn:async(data:z.infer<typeof leadSchema>)=>{
   const {error}=await supabase.from("advertiser_leads").insert({business_name:data.businessName,contact_name:data.contactName,email:data.email,phone:data.phone||null,website:data.website||null,notes:businessInquiryNotes(data.service,city.site_name,data.reach,data.markets,data.notes),source:"advertise_page",status:"new"});
   if(error)throw error;
  },
  onSuccess:()=>{setSubmitted(true);setForm(initial);setErrors({})}
 });
 function selectReach(reach:AdReach){
  setForm(old=>({...old,service:"advertising",reach,markets:""}));setSubmitted(false);
 }
 function chooseService(service:BusinessService){setForm(old=>({...old,service,markets:""}));setSubmitted(false)}
 function submit(e:React.FormEvent){
  e.preventDefault();if(!ready||inquiry.isPending||submitted)return;
  const parsed=leadSchema.safeParse(form);
  if(!parsed.success){setErrors(Object.fromEntries(parsed.error.issues.map(issue=>[String(issue.path[0]),issue.message])));return}
  setErrors({});inquiry.mutate(parsed.data);
 }
 const field=(key:Exclude<keyof typeof initial,"service"|"reach"|"markets"|"notes">,label:string,type="text",required=false)=>(
  <div><label htmlFor={key} className="mb-1 block text-sm font-medium text-brief-ink">{label}{required?" *":""}</label><Input id={key} type={type} required={required} maxLength={key==="email"||key==="website"?255:key==="phone"?20:100} value={form[key]} onChange={e=>setForm(old=>({...old,[key]:e.target.value}))} aria-invalid={!!errors[key]} className="min-h-11 bg-white"/>{errors[key]&&<p className="mt-1 text-xs text-red-700">{errors[key]}</p>}</div>
 );
 return <PageShell>
  <PageMeta title={"For businesses — Advertising, websites & marketing | "+city.site_name} description={"Share a local business story, discuss clearly labeled advertising, or request website and marketing services in "+city.city_name+"."} path="/advertise"/>
  <div className="mx-auto max-w-5xl space-y-7">
   <header className="rounded-xl border border-[#ded9cb] bg-[#fffdf8] p-5 sm:p-8">
    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brief-accent">For businesses · Local partnerships</p>
    <h1 className="mt-3 max-w-2xl font-display text-3xl font-bold leading-tight text-brief-ink sm:text-5xl">A stronger local business starts here.</h1>
    <p className="mt-3 max-w-2xl text-base text-slate-700">Tell your story, reach new customers, or improve your online presence. {city.site_name} connects local businesses with their community and offers a separate way to discuss marketing support.</p>
    <a href="#advertising-inquiry" className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-brief-accent px-4 text-sm font-semibold text-white">Talk about your business →</a>
    <p className="mt-3 text-xs text-slate-600">Founding local partnerships · Measured results, no guaranteed audience or sales.</p>
   </header>
   <section aria-label="Ways to work with the Brief" className="grid gap-3 md:grid-cols-3">
    <article className="flex flex-col rounded-xl border border-[#ded9cb] bg-white p-4"><p className="text-xs font-semibold text-brief-accent">01 · Community</p><h2 className="mt-1 font-display text-xl font-bold text-brief-ink">Get featured</h2><p className="mt-2 flex-1 text-sm text-slate-600">Share a milestone, opening or the people behind your business. Free editorial consideration; no purchase required.</p><Link to={city.id==="default"?"/submit?kind=tip&topic=business":"/submit?kind=tip"} className="mt-3 inline-flex min-h-11 items-center font-semibold text-sm text-brief-accent underline">Share your story →</Link></article>
    <article className="flex flex-col rounded-xl border border-[#ded9cb] bg-white p-4"><p className="text-xs font-semibold text-brief-accent">02 · Advertising</p><h2 className="mt-1 font-display text-xl font-bold text-brief-ink">Reach more customers</h2><p className="mt-2 flex-1 text-sm text-slate-600">Ask about clearly labeled placements in the local edition or register interest in future network campaigns.</p><a href="#advertising-options" className="mt-3 inline-flex min-h-11 items-center font-semibold text-sm text-brief-accent underline">Explore advertising →</a></article>
    <article className="flex flex-col rounded-xl border border-[#ded9cb] bg-white p-4"><p className="text-xs font-semibold text-brief-accent">03 · Business services</p><h2 className="mt-1 font-display text-xl font-bold text-brief-ink">Grow your business</h2><p className="mt-2 flex-1 text-sm text-slate-600">Need a better website, more consistent social content or a clearer marketing plan? Let's discuss a scoped project.</p><a href="#business-services" className="mt-3 inline-flex min-h-11 items-center font-semibold text-sm text-brief-accent underline">Explore services →</a></article>
   </section>
   <section id="advertising-options" aria-label="Advertising reach" className="scroll-mt-24"><h2 className="font-display text-2xl font-bold text-brief-ink">Choose the reach you're interested in</h2><div className="mt-3 grid gap-3 md:grid-cols-3">{AD_REACH.map(reach=><article key={reach} className="flex flex-col rounded-lg border border-[#ded9cb] bg-white p-4"><p className="text-xs font-semibold uppercase tracking-wide text-brief-accent">{reach==="local"?"Local pilot · inquiries open":"Future availability · interest only"}</p><h3 className="mt-2 font-display text-xl font-bold text-brief-ink">{scopes[reach].title}</h3><p className="mb-4 mt-2 flex-1 text-sm text-slate-600">{scopes[reach].description}</p><a href="#advertising-inquiry" onClick={()=>selectReach(reach)} className="inline-flex min-h-11 items-center rounded-md border border-[#ded9cb] px-3 text-sm font-semibold text-brief-accent hover:bg-brief-selected">{reach==="local"?"Ask about local advertising":"Register interest"} →</a></article>)}</div></section>
   <section aria-label="Local sponsorship options"><h2 className="font-display text-2xl font-bold text-brief-ink">Local sponsorship options</h2><p className="mt-1 text-sm text-slate-600">Discuss placement, timing and availability before committing. No payment is taken here.</p><div className="mt-3 grid gap-3 sm:grid-cols-2">
    <article className="rounded-lg border border-[#ded9cb] bg-[#fffdf8] p-4"><h3 className="font-semibold text-brief-ink">Directory sponsorship</h3><p className="mt-2 text-sm text-slate-600">A clearly labeled sponsor placement in the local business directory. A proposed founding rate is $100/month, subject to agreement.</p></article>
    <article className="rounded-lg border border-[#ded9cb] bg-[#fffdf8] p-4"><h3 className="font-semibold text-brief-ink">Newsletter sponsorship</h3><p className="mt-2 text-sm text-slate-600">Planned once newsletter delivery and audience readiness are verified. Proposed founding rate: $400/month. Register interest only.</p></article>
   </div><p className="mt-3 text-sm text-slate-600">Ask about website placements or a custom campaign. Reporting is based on available measured activity, not estimated reach.</p></section>
   <section id="business-services" aria-label="Website and marketing services" className="scroll-mt-24">
    <h2 className="font-display text-2xl font-bold text-brief-ink">Website & marketing services</h2><p className="mt-1 text-sm text-slate-600">Founding-client inquiries are open. We agree on scope, capacity, ownership, costs and deliverables before starting work.</p>
    <div className="mt-3 grid gap-3 md:grid-cols-3">{([{key:"website",title:"A website you're proud of",body:"New websites, mobile-friendly redesigns, clear service pages, contact forms and ongoing site care."},{key:"marketing",title:"Show up consistently",body:"Brand-aligned social content, seasonal campaigns, email and local search visibility."},{key:"both",title:"A connected growth plan",body:"Website and marketing services together, with advertising discussed separately."}] as const).map(item=><article key={item.key} className="flex flex-col rounded-lg border border-[#ded9cb] bg-white p-4"><h3 className="font-display text-lg font-bold text-brief-ink">{item.title}</h3><p className="mt-2 flex-1 text-sm text-slate-600">{item.body}</p><a href="#advertising-inquiry" onClick={()=>chooseService(item.key)} className="mt-4 inline-flex min-h-11 items-center rounded border border-[#ded9cb] px-3 text-sm font-semibold text-brief-accent">Discuss {item.key==="website"?"a website":item.key==="marketing"?"marketing":"a combined plan"} →</a></article>)}</div>
    <p className="mt-3 text-xs text-slate-600">Custom proposals only. No automatic purchase, promised sales, or access to your accounts.</p>
   </section>
   <section className="rounded-xl border border-[#ded9cb] bg-[#fffdf8] p-4 sm:p-5"><h2 className="font-display text-lg font-bold text-brief-ink">Editorial coverage is always separate.</h2><p className="mt-1 text-sm text-slate-700">You never have to advertise or buy marketing services to submit an event or be considered for a community story. Commercial inquiries and editorial decisions are separate. Paid placements and publisher-owned promotions are clearly identified.</p>{city.id==="default"&&<Link to="/submit?kind=tip&topic=business" className="inline-flex min-h-11 items-center text-sm font-semibold text-brief-accent underline">Share a business update for free →</Link>}</section>
   <section id="advertising-inquiry" className="scroll-mt-24 rounded-xl border border-[#ded9cb] bg-white p-4 sm:p-6">
    <h2 className="font-display text-2xl font-bold text-brief-ink">Tell us what you need</h2><p className="mt-1 text-sm text-slate-600">Advertising and service inquiries go to our partnership desk. Nothing is purchased or booked by submitting this form.</p>
    {submitted?<div className="mt-4 space-y-3"><p role="status" className="rounded-md bg-brief-selected p-3 text-sm font-semibold text-brief-ink">Thank you. Your inquiry has been recorded for review.</p><button type="button" onClick={()=>{setSubmitted(false);inquiry.reset()}} className="min-h-11 text-sm font-semibold text-brief-accent underline">Send another inquiry</button></div>:<form data-ready={ready?"true":"false"} onSubmit={submit} className="mt-4"><fieldset disabled={!ready||inquiry.isPending} className="min-w-0 space-y-4">
     <label htmlFor="service" className="block text-sm font-medium text-brief-ink">I’m interested in<select id="service" value={form.service} onChange={e=>chooseService(e.target.value as BusinessService)} className="mt-1 min-h-11 w-full rounded-md border bg-white px-3">{BUSINESS_SERVICES.map(service=><option key={service} value={service}>{BUSINESS_SERVICE_LABELS[service]}</option>)}</select></label>
     {form.service==="advertising"&&<><label htmlFor="reach" className="block text-sm font-medium text-brief-ink">Campaign reach<select id="reach" value={form.reach} onChange={e=>selectReach(e.target.value as AdReach)} className="mt-1 min-h-11 w-full rounded-md border bg-white px-3">{AD_REACH.map(reach=><option key={reach} value={reach}>{AD_REACH_LABELS[reach]}</option>)}</select></label>
     {form.reach!=="local"&&<><p className="text-xs text-slate-600">Interest only — campaigns outside the local pilot depend on future edition availability.</p><label htmlFor="markets" className="block text-sm font-medium text-brief-ink">Desired cities, regions or states (optional)<Input id="markets" maxLength={250} value={form.markets} onChange={e=>setForm(old=>({...old,markets:e.target.value}))} placeholder="e.g. southern Wisconsin, all future editions" className="mt-1 min-h-11"/></label></>}</>}
     <div className="grid gap-3 sm:grid-cols-2">{field("businessName","Business name","text",true)}{field("contactName","Contact name","text",true)}{field("email","Email","email",true)}{field("phone","Phone (optional)","tel")}</div>
     {field("website","Website (optional)","url")}
     <label htmlFor="notes" className="block text-sm font-medium text-brief-ink">{form.service==="advertising"?"What would you like to promote?":"What would you like to improve?"}<Textarea id="notes" maxLength={600} value={form.notes} onChange={e=>setForm(old=>({...old,notes:e.target.value}))} rows={4} placeholder={form.service==="advertising"?"Products, services, campaign goals, budget or preferred dates.":"Tell us about your current website, goals, budget and timing."} className="mt-1"/></label>
     {inquiry.isError&&<p role="alert" className="text-sm text-red-700">Unable to record your inquiry. Please try again.</p>}
     <button type="submit" className="min-h-11 w-full rounded-lg bg-brief-accent px-4 text-sm font-semibold text-white disabled:opacity-50">{inquiry.isPending?"Submitting…":"Submit Inquiry"}</button>
     <p className="text-xs text-slate-600">Your contact details are used to review and follow up on your inquiry. No paid agreement is created.</p>
    </fieldset></form>}
   </section>
  </div>
 </PageShell>
}
