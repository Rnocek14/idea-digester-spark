import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import PageShell from "@/components/PageShell";
import { PageMeta } from "@/components/PageMeta";
import { LG_CORE_KEYWORDS, LG_GEO_KEYWORDS } from "@/lib/seoKeywords";
import { toast } from "sonner";
import { z } from "zod";

const leadSchema = z.object({
  businessName: z.string().trim().min(1, "Business name is required").max(100),
  contactName: z.string().trim().min(1, "Contact name is required").max(100),
  email: z.string().trim().email("Invalid email address").max(255),
  phone: z.string().trim().max(20).optional(),
  website: z.string().trim().max(255).optional(),
  notes: z.string().trim().max(1000).optional(),
});

const Advertise = () => {
  const [formData, setFormData] = useState({
    businessName: "",
    contactName: "",
    email: "",
    phone: "",
    website: "",
    notes: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted,setSubmitted]=useState(false);
  const [hydrated,setHydrated]=useState(false);
  useEffect(()=>setHydrated(true),[]);

  // Title is set via <PageMeta /> in the render tree.

  const submitLeadMutation = useMutation({
    mutationFn: async (data: z.infer<typeof leadSchema>) => {
      // Public RLS permits INSERT, not reading private advertiser records.
      const {error}=await supabase.from("advertiser_leads").insert({
        business_name:data.businessName,contact_name:data.contactName,email:data.email,
        phone:data.phone||null,website:data.website||null,notes:data.notes||null,
        source:"advertise_page",status:"new",
      });
      if(error)throw error;
      // Inquiries are reviewed in the admin Leads queue, not through an
      // unauthenticated, client-controlled email notification.
    },
    onSuccess: () => {
      setSubmitted(true);
      toast.success("Thank you. Your inquiry has been recorded.");
      setFormData({
        businessName: "",
        contactName: "",
        email: "",
        phone: "",
        website: "",
        notes: "",
      });
      setErrors({});
    },
    onError: () => {
      toast.error("Failed to submit inquiry. Please try again.");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if(!hydrated||submitLeadMutation.isPending)return;
    setErrors({});

    const result = leadSchema.safeParse(formData);
    if (!result.success) {
      const newErrors: Record<string, string> = {};
      result.error.issues.forEach((err) => {
        if (err.path[0]) {
          newErrors[err.path[0] as string] = err.message;
        }
      });
      setErrors(newErrors);
      return;
    }

    submitLeadMutation.mutate(result.data);
  };

  return (
    <PageShell
      title="Advertise with Lake Geneva Brief"
      description="Sponsor the Lake Geneva Brief newsletter and reach local readers with targeted, trackable campaigns."
    >
      <PageMeta
        title="Advertise with Lake Geneva Brief — Sponsor Local News"
        description="Discuss a founding local partnership with Lake Geneva Brief. Clearly labeled directory and future newsletter sponsorship opportunities."
        path="/advertise"
        keywords={[
          ...LG_CORE_KEYWORDS,
          ...LG_GEO_KEYWORDS,
          "advertise Lake Geneva",
          "Lake Geneva advertising",
          "Lake Geneva sponsorship",
          "Lake Geneva newsletter sponsor",
          "local advertising Lake Geneva WI",
          "Walworth County advertising",
        ]}
      />
      {/* Hero */}
      <header className="mb-10 space-y-4">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Lake Geneva Brief · Advertise
        </p>

        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-xl space-y-3">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Advertise with Lake Geneva Brief
            </h1>
            <p className="text-base font-medium text-slate-800">
              Help build a useful local publication for the Geneva Lake community.
            </p>
            <p className="text-sm text-slate-600">
              Lake Geneva Brief is a local information pilot. We are building our reader audience and inviting businesses to discuss clearly labeled sponsorships. No purchase is required to submit an event or be considered for editorial coverage.
            </p>
            <div className="flex flex-wrap gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
                📬 Weekly newsletter
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
                🧭 Local directory placement
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
                📊 Performance reporting
              </span>
            </div>
          </div>

          <div className="max-w-sm rounded-xs border border-slate-200 bg-stone-50 p-5 text-sm text-slate-700">
            <p className="font-semibold text-slate-900 mb-2">Founding local partnerships</p>
            <p>We are early in the pilot. Audience size and campaign results will be reported using measured activity, not projected reach. Ask about a partnership before committing to a paid placement.</p>
          </div>
        </div>
      </header>

      {/* Packages */}
      <section className="mb-10 space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Sponsorship options
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {/* Primary package */}
          <article className="relative flex flex-col rounded-xs border border-amber-200 bg-white p-5 shadow-xs ring-1 ring-amber-100">
            <div className="absolute right-4 top-4 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800">
              Planned availability
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              Featured Newsletter Sponsor
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Planned weekly placement, available only after delivery and audience readiness are verified. Register interest; no payment is taken.
            </p>

            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-2xl font-semibold text-slate-900">$400</span>
              <span className="text-xs text-slate-500">/month · proposed rate</span>
            </div>

            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li>• Prime placement in weekly email</li>
              <li>• Reporting on available measured clicks</li>
              <li>• Sponsor badge in business directory</li>
              <li>• Optional reviewed social feature</li>
            </ul>
          </article>

          {/* Secondary package */}
          <article className="flex flex-col rounded-xs border border-slate-100 bg-white p-5 shadow-xs">
            <h3 className="text-base font-semibold text-slate-900">
              Directory Sponsor
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Discuss a clearly labeled directory sponsorship. Placement and reporting are agreed before payment.
            </p>

            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-lg font-semibold text-slate-900">$100</span>
              <span className="text-xs text-slate-500">/month · proposed rate</span>
            </div>

            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li>• Sponsor badge and highlight</li>
              <li>• Top-of-category placement</li>
              <li>• Logo, description, contact info</li>
            </ul>
          </article>
        </div>
      </section>

      {/* Lead form */}
      <section className="rounded-xs border border-slate-100 bg-white p-6 shadow-xs">
        <div className="mb-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Get a custom proposal
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Tell us a bit about your business and goals. We review inquiries in our local partnership queue.
          </p>
        </div>

        {submitted&&<p role="status" className="mb-4 rounded border border-slate-200 bg-stone-50 p-3 text-sm">Thank you. Your inquiry has been recorded for review.</p>}
        <form onSubmit={handleSubmit} data-ready={hydrated?"true":"false"} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="businessName" className="block text-xs font-medium text-slate-700 mb-1">
                Business Name *
              </label>
              <Input
                id="businessName"
                value={formData.businessName}
                onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                className={`w-full rounded-xs border bg-slate-50 px-3 py-2 text-sm
                           focus:border-blue-500 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-100 ${
                  errors["businessName"] ? "border-red-500" : "border-slate-200"
                }`}
              />
              {errors["businessName"] && (
                <p className="mt-1 text-xs text-red-600">{errors["businessName"]}</p>
              )}
            </div>

            <div>
              <label htmlFor="contactName" className="block text-xs font-medium text-slate-700 mb-1">
                Contact Name *
              </label>
              <Input
                id="contactName"
                value={formData.contactName}
                onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                className={`w-full rounded-xs border bg-slate-50 px-3 py-2 text-sm
                           focus:border-blue-500 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-100 ${
                  errors["contactName"] ? "border-red-500" : "border-slate-200"
                }`}
              />
              {errors["contactName"] && (
                <p className="mt-1 text-xs text-red-600">{errors["contactName"]}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-slate-700 mb-1">
                Email *
              </label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className={`w-full rounded-xs border bg-slate-50 px-3 py-2 text-sm
                           focus:border-blue-500 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-100 ${
                  errors["email"] ? "border-red-500" : "border-slate-200"
                }`}
              />
              {errors["email"] && (
                <p className="mt-1 text-xs text-red-600">{errors["email"]}</p>
              )}
            </div>

            <div>
              <label htmlFor="phone" className="block text-xs font-medium text-slate-700 mb-1">
                Phone
              </label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full rounded-sm border border-slate-200 bg-slate-50 px-3 py-2 text-sm
                           focus:border-blue-500 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="website" className="block text-xs font-medium text-slate-700 mb-1">
              Website
            </label>
            <Input
              id="website"
              type="url"
              value={formData.website}
              onChange={(e) => setFormData({ ...formData, website: e.target.value })}
              className="w-full rounded-sm border border-slate-200 bg-slate-50 px-3 py-2 text-sm
                         focus:border-blue-500 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label htmlFor="notes" className="block text-xs font-medium text-slate-700 mb-1">
              What are you interested in?
            </label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={4}
              placeholder="Tell us about your advertising goals..."
              className={`w-full rounded-xs border bg-slate-50 px-3 py-2 text-sm
                         focus:border-blue-500 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-100 ${
                errors["notes"] ? "border-red-500" : "border-slate-200"
              }`}
            />
            {errors["notes"] && (
              <p className="mt-1 text-xs text-red-600">{errors["notes"]}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitLeadMutation.isPending||!hydrated}
            className="w-full rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
          >
            {submitLeadMutation.isPending ? "Submitting..." : "Submit Inquiry"}
          </button>

          <p className="mt-2 text-[11px] text-center text-slate-500">
            We use this information to review and follow up on your inquiry. Submitting does not create a paid agreement.
          </p>
        </form>
      </section>
    </PageShell>
  );
};

export default Advertise;
