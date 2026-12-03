import {businessTip} from "@/lib/businessParticipation";
import { useEffect, useState } from "react";
import { useSearchParams } from "@/lib/router-compat";
import { PublicHeader } from "@/components/PublicHeader";
import { useCityConfig } from "@/hooks/useCityConfig";
import { Link } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Heart, CalendarPlus, Mail } from "lucide-react";
import { PageMeta } from "@/components/PageMeta";
import {NOTICE_TYPES,noticeRequest} from "@/lib/neighborhoodNotices";

type Kind = "event" | "local_love" | "tip";

async function submit(payload: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("submit-community", {
    body: payload,
  });
  if (error) throw error;
  if (data && (data as any).error) throw new Error((data as any).error);
  return data;
}

function SharedFields({
  values,
  set,
}: {
  values: Record<string, string>;
  set: (k: string, v: string) => void;
}) {
  return (
    <div className="grid sm:grid-cols-2 gap-3 pt-2">
      <div>
        <Label htmlFor="submitter_name" className="text-xs">Your name (optional)</Label>
        <Input
          id="submitter_name"
          value={values["submitter_name"] || ""}
          onChange={(e) => set("submitter_name", e.target.value)}
          placeholder="So we can credit you"
        />
      </div>
      <div>
        <Label htmlFor="submitter_email" className="text-xs">Email (optional)</Label>
        <Input
          id="submitter_email"
          type="email"
          value={values["submitter_email"] || ""}
          onChange={(e) => set("submitter_email", e.target.value)}
          placeholder="If we have questions"
        />
      </div>
    </div>
  );
}

function HoneyPot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      type="text"
      name="company_website"
      tabIndex={-1}
      autoComplete="off"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="hidden"
      aria-hidden="true"
    />
  );
}

function EventForm() {
  const [v, setV] = useState<Record<string, string>>({ category: "community" });
  const [hp, setHp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const set = (k: string, val: string) => setV((p) => ({ ...p, [k]: val }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!v["title"] || !v["summary"] || !v["event_date"]) {
      toast.error("Title, description, and date are required.");
      return;
    }
    setSubmitting(true);
    try {
      await submit({
        kind: "event",
        honeypot: hp,
        title: v["title"],
        summary: v["summary"],
        event_date: v["event_date"],
        event_time: v["event_time"] || undefined,
        venue: v["venue"] || undefined,
        original_url: v["original_url"] || undefined,
        category: v["category"] || "community",
        submitter_name: v["submitter_name"] || undefined,
        submitter_email: v["submitter_email"] || undefined,
      });
      toast.success("Event submitted. We'll review it soon.");
      setV({ category: "community" });
    } catch (err: any) {
      toast.error(err?.message || "Could not submit. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <HoneyPot value={hp} onChange={setHp} />
      <div>
        <Label htmlFor="title">Event name</Label>
        <Input id="title" value={v["title"] || ""} onChange={(e) => set("title", e.target.value)} required />
      </div>
      <div>
        <Label htmlFor="summary">What is it? (1–3 sentences)</Label>
        <Textarea id="summary" rows={3} value={v["summary"] || ""} onChange={(e) => set("summary", e.target.value)} required />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor="event_date">Date</Label>
          <Input id="event_date" type="date" value={v["event_date"] || ""} onChange={(e) => set("event_date", e.target.value)} required />
        </div>
        <div>
          <Label htmlFor="event_time">Time (optional)</Label>
          <Input id="event_time" type="time" value={v["event_time"] || ""} onChange={(e) => set("event_time", e.target.value)} />
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label htmlFor="venue">Venue</Label>
          <Input id="venue" value={v["venue"] || ""} onChange={(e) => set("venue", e.target.value)} placeholder="Where in Lake Geneva" />
        </div>
        <div>
          <Label htmlFor="original_url">Link (optional)</Label>
          <Input id="original_url" type="url" value={v["original_url"] || ""} onChange={(e) => set("original_url", e.target.value)} placeholder="https://" />
        </div>
      </div>
      <SharedFields values={v} set={set} />
      <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
        {submitting ? "Submitting…" : "Submit event"}
      </Button>
    </form>
  );
}

function LocalLoveForm({
  initialSubject,
  initialBodyPrefix,
}: { initialSubject?: string | undefined; initialBodyPrefix?: string | undefined } = {}) {
  const [v, setV] = useState<Record<string, string>>({
    category: "places",
    subject_name: initialSubject || "",
    body: initialBodyPrefix || "",
  });
  const [hp, setHp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const set = (k: string, val: string) => setV((p) => ({ ...p, [k]: val }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!v["body"] || v["body"].length < 4) {
      toast.error("Tell us a little more.");
      return;
    }
    setSubmitting(true);
    try {
      await submit({
        kind: "local_love",
        honeypot: hp,
        category: v["category"] as "people" | "places" | "moments",
        body: v["body"],
        subject_name: v["subject_name"] || undefined,
        submitter_name: v["submitter_name"] || undefined,
        submitter_email: v["submitter_email"] || undefined,
        submitter_town: v["submitter_town"] || undefined,
      });
      toast.success("Thanks — we'll review and post it on the Local Love wall.");
      setV({ category: "people" });
    } catch (err: any) {
      toast.error(err?.message || "Could not submit. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const len = (v["body"] || "").length;

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <HoneyPot value={hp} onChange={setHp} />
      <div>
        <Label className="text-xs">What kind of love?</Label>
        <div className="flex gap-2 mt-1">
          {(["people", "places", "moments"] as const).map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => set("category", c)}
              className={`px-3 py-1.5 rounded-full text-sm border capitalize ${
                v["category"] === c
                  ? "bg-rose-600 text-white border-rose-600"
                  : "bg-white text-slate-700 border-slate-300"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      <div>
        <Label htmlFor="subject_name">Who or what are you celebrating?</Label>
        <Input id="subject_name" value={v["subject_name"] || ""} onChange={(e) => set("subject_name", e.target.value)} placeholder="A person, business, or moment" />
      </div>
      <div>
        <Label htmlFor="body">In 280 characters or less</Label>
        <Textarea id="body" rows={4} maxLength={280} value={v["body"] || ""} onChange={(e) => set("body", e.target.value)} required />
        <p className="text-[11px] text-slate-500 mt-1">{len}/280</p>
      </div>
      <div>
        <Label htmlFor="submitter_town" className="text-xs">Your town (optional)</Label>
        <Input id="submitter_town" value={v["submitter_town"] || ""} onChange={(e) => set("submitter_town", e.target.value)} placeholder="Lake Geneva, Fontana, etc." />
      </div>
      <SharedFields values={v} set={set} />
      <Button type="submit" disabled={submitting} className="w-full sm:w-auto bg-rose-600 hover:bg-rose-700">
        {submitting ? "Submitting…" : "Send some love"}
      </Button>
    </form>
  );
}

function TipForm({ business = false, notice = false, photo = false, directory = false }: { business?: boolean; notice?:boolean; photo?:boolean; directory?:boolean }) {
  const [noticeKind,setNoticeKind]=useState<string>("announcement");
  const [v, setV] = useState<Record<string, string>>({});
  const [hp, setHp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [ready,setReady]=useState(false),[receipt,setReceipt]=useState("");
  useEffect(()=>setReady(true),[]);
  const set = (k: string, val: string) => setV((p) => ({ ...p, [k]: val }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if(!ready||submitting)return;
    setReceipt("");
    if (!v["body"] || v["body"].length < 4) {
      toast.error("Tell us a little more.");
      return;
    }
    setSubmitting(true);
    try {
      await submit({
        kind: "tip",
        honeypot: hp,
        body: notice ? noticeRequest(noticeKind,v["body"]) : photo ? "Local photo suggestion: "+v["body"] : directory ? "Directory suggestion: "+v["body"] : business ? businessTip(v["business_name"]||"",v["body"]) : v["body"],
        submitter_name: v["submitter_name"] || undefined,
        submitter_email: v["submitter_email"] || undefined,
      });
      setReceipt(notice?"Notice request received for editorial review.":photo?"Photo suggestion received for rights review.":directory?"Listing suggestion received for review.":business?"Business update received for editorial review.":"Got it. Thanks for the tip.");
      setV({});
    } catch (err: any) {
      toast.error(err?.message || "Could not submit. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} data-ready={ready?"true":"false"}>
      <fieldset disabled={!ready||submitting} className="min-w-0 space-y-3">
      <HoneyPot value={hp} onChange={setHp} />
      <div>
        {notice&&<label className="mb-3 block text-sm font-medium">Notice type<select aria-label="Notice type" value={noticeKind} onChange={e=>setNoticeKind(e.target.value)} className="mt-1 min-h-11 w-full rounded border px-3">{NOTICE_TYPES.map(t=><option key={t.key} value={t.key}>{t.label}</option>)}</select></label>}
        {business&&<div className="mb-3"><Label htmlFor="business-name">Business name</Label><Input id="business-name" required maxLength={120} value={v["business_name"]||""} onChange={e=>set("business_name",e.target.value)}/><p className="mt-1 text-xs text-slate-600">Openings, new menus, owner stories, seasonal updates and events are all welcome.</p></div>}
        <Label htmlFor="tip-body">{notice?"What should neighbors know?":photo?"Tell us about the photograph":directory?"What should we add or correct?":business ? "What’s new at your business?" : "What should we look into?"}</Label>
        <Textarea
          id="tip-body"
          rows={5}
          maxLength={notice||photo||business||directory?1850:2000}
          value={v["body"] || ""}
          onChange={(e) => set("body", e.target.value)}
          placeholder={notice?"Description, relevant dates and a public organizer or source link. No private addresses or urgent reports.":photo?"Location, date, photographer, photo link and permission to share.":directory?"Business or place name, location, public website and the information we should add or correct.":business ? "What’s new, date, location and a public website or source link. Include only details suitable for review." : "A story idea, a memory, a heads-up. Links welcome."}
          required
        />
      </div>
      <SharedFields values={v} set={set} />
      <p className="text-xs text-slate-500">
        {notice?"Your request stays private until an editor writes a separate public notice. Not for emergencies.":photo?"This is a suggestion, not an upload. We check permission before using images.":directory?"Your suggestion is private. We verify details before updating the public listing.":business?"Free to submit. We verify facts and permission before publishing. Your contact details stay private. Publication is not guaranteed.":"Tips stay private. If we use yours in a story, we’ll reach out first."}
      </p>
      <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
        {submitting ? "Sending…" : notice?"Send notice for review":photo?"Send photo suggestion":directory?"Send listing suggestion":business?"Send business update":"Send tip"}
      </Button>
      </fieldset>
      {receipt&&<p role="status" className="mt-3 rounded-md bg-brief-selected p-3 text-sm font-semibold text-brief-ink">{receipt}</p>}
    </form>
  );
}

export default function Submit() {
  const city = useCityConfig();
  const [params] = useSearchParams();
  const business = city.id==="default" && params.get("topic") === "business";
  const notice=city.id==="default"&&params.get("topic")==="notice";
  const photo=city.id==="default"&&params.get("topic")==="photo";
  const directory=city.id==="default"&&params.get("topic")==="directory";
  const initialKind = (params.get("kind") as Kind) || "event";
  const [tab, setTab] = useState<Kind>(
    initialKind === "local_love" || initialKind === "tip" || initialKind === "event"
      ? initialKind
      : "event",
  );
  const stopSlug = params.get("stop") || "";
  const stopName = params.get("stop_name") || "";
  const shorePathContext = stopName
    ? { subject: stopName, prefix: `Shore Path · ${stopName}: ` }
    : null;

  useEffect(() => {
    if (initialKind === "local_love" || initialKind === "tip" || initialKind === "event") setTab(initialKind);
  }, [stopSlug, initialKind]);

  return (
    <div className="min-h-screen bg-stone-50">
      <PageMeta
        title={`Share something local — ${city.site_name}`}
        description="Send the Brief an event, a neighborly shout-out, or a story tip. Every submission is read by a human editor before it's published."
        path="/submit"
      />
      <PublicHeader />
      <main className="mx-auto max-w-3xl px-4 sm:px-6 py-8">
        <header className="mb-6">
          <h1 className="font-display text-3xl font-semibold text-slate-900 tracking-tight">Share something local</h1>
          <p className="text-slate-600 mt-2 text-sm leading-relaxed">
            Have an event, a neighborhood story or news from a local business? Help {city.city_name} stay connected. Sharing is free; submissions are reviewed before publication.
          </p>
        </header>

        <div className="mb-5 rounded-lg border border-slate-200 bg-white p-4"><p className="font-semibold text-sm text-slate-900">Local business owner?</p><p className="mt-1 text-sm text-slate-600">Tell us about an opening, a new menu, an event or a community milestone.</p><Link to="/submit?kind=tip&topic=business" onClick={() => setTab("tip")} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-blue-700 underline">Share a business update</Link></div>
        <Tabs value={tab} onValueChange={(v) => setTab(v as Kind)} className="w-full">
          <TabsList className="grid h-auto min-h-12 grid-cols-3 w-full mb-4">
            <TabsTrigger value="event" className="min-h-11 gap-1"><CalendarPlus className="hidden sm:block h-4 w-4" />Event</TabsTrigger>
            <TabsTrigger value="local_love" className="min-h-11 gap-1"><Heart className="hidden sm:block h-4 w-4" />Shout-out</TabsTrigger>
            <TabsTrigger value="tip" className="min-h-11 gap-1"><Mail className="hidden sm:block h-4 w-4" />Story / tip</TabsTrigger>
          </TabsList>
          <div className="rounded-md border border-slate-200 bg-white p-5 sm:p-6">
            {shorePathContext && tab === "local_love" && (
              <p className="text-xs text-slate-600 mb-3 italic">
                Sharing a memory from <strong>{shorePathContext.subject}</strong> on the Shore Path.
              </p>
            )}
            <TabsContent value="event"><EventForm /></TabsContent>
            <TabsContent value="local_love">
              <LocalLoveForm
                initialSubject={shorePathContext?.subject}
                initialBodyPrefix={shorePathContext?.prefix}
              />
            </TabsContent>
            <TabsContent value="tip"><TipForm key={notice?"notice":photo?"photo":directory?"directory":business?"business":"tip"} business={business} notice={notice} photo={photo} directory={directory}/></TabsContent>
          </div>
        </Tabs>

        <p className="text-xs text-slate-500 mt-6 text-center">
          Submissions are reviewed by a human before anything is published.
        </p>
      </main>
    </div>
  );
}