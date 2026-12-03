import * as React from "react";
import { Link, useLocation } from "@/lib/router-compat";
import { captureCampaign, validCampaign } from "@/lib/briefCampaigns";
import { PublicHeader } from "@/components/PublicHeader";
import { useCityConfig } from "@/hooks/useCityConfig";

type PageShellProps = {
  title?: string | undefined;
  description?: string | undefined;
  children: React.ReactNode;
  fullWidth?: boolean | undefined;
};

const PageShell: React.FC<PageShellProps> = ({
  children,
  fullWidth = false,
}) => {
  const city = useCityConfig();
  const location=useLocation();
  const currentCampaign=validCampaign(new URLSearchParams(location.search.replace(/^\?+/, "")).get("campaign"));
  const signupHref="/"+(currentCampaign?"?campaign="+currentCampaign:"")+"#subscribe";
  React.useEffect(()=>{if(city.id==="default")captureCampaign()},[city.id,location.pathname,location.search]);

  return (
    <div data-brief-edition={city.id === "default" ? "lake" : "town"} className="min-h-screen bg-brief-paper text-slate-900">
      <PublicHeader signupHref={signupHref} />

      {/* Main content */}
      <main className={fullWidth 
        ? "pb-10 pt-4 sm:pt-5" 
        : "mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-6 lg:px-8"
      }>
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#ded9cb] bg-[#fffdf8]">
        <div className="mx-auto max-w-6xl px-4 py-8">
          {/* Signed editor's note */}
          <div className="flex flex-col items-center text-center gap-3">
            <span
              className="text-xl text-slate-800"
              style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700 }}
            >
              {city.site_name}
            </span>
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[var(--shore-terracotta)]/40" />
              <span className="text-[11px] uppercase tracking-[0.22em] text-[var(--shore-terracotta)]/80">
                {city.theme.footer_kicker}
              </span>
              <span className="h-px w-8 bg-[var(--shore-terracotta)]/40" />
            </div>
            <p
              className="max-w-md text-sm italic text-slate-600 leading-relaxed"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              {city.theme.editor_note}
            </p>
          </div>

          {/* Utility row */}
          <div className="mt-8 pt-5 border-t border-slate-100 flex flex-col items-center justify-between gap-3 text-xs text-slate-500 sm:flex-row">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link to="/events" className="hover:text-slate-900 hover:underline">
                Events
              </Link>
              <span className="text-slate-400">·</span>
              <Link to="/incidents" className="hover:text-slate-900 hover:underline">
                Incidents
              </Link>
              <span className="text-slate-400">·</span>
              <Link to="/guides" className="hover:text-slate-900 hover:underline">
                Guides
              </Link>
              <span className="text-slate-400">·</span>
              <Link to="/nightlife" className="hover:text-slate-900 hover:underline">
                Nightlife
              </Link>
              <span className="text-slate-400">·</span>
              <Link to="/jobs" className="hover:text-slate-900 hover:underline">
                Jobs
              </Link>
              <span className="text-slate-400">·</span>
              <Link to="/deals" className="hover:text-slate-900 hover:underline">
                Deals
              </Link>
              <span className="text-slate-400">·</span>
              <Link to="/selling-lake-geneva" className="hover:text-slate-900 hover:underline">
                Selling Your Home?
              </Link>
              <span className="text-slate-400">·</span>
              <Link to="/directory" className="hover:text-slate-900 hover:underline">
                Directory
              </Link>
              <span className="text-slate-400">·</span>
              <Link to="/advertise" className="hover:text-slate-900 hover:underline">
                Advertise
              </Link>
              <span className="text-slate-400">·</span>
              <Link to="/submit" className="hover:text-slate-900 hover:underline">
                Share something
              </Link>
              <span className="text-slate-400">·</span>
              <Link to="/cities" className="hover:text-slate-900 hover:underline">
                Your City
              </Link>
              <span className="text-slate-400">·</span>
              <Link to="/about" className="hover:text-slate-900 hover:underline">
                About
              </Link>
              <span className="text-slate-400">·</span>
              <Link to="/privacy" className="hover:text-slate-900 hover:underline">
                Privacy
              </Link>
              <span className="text-slate-400">·</span>
              <Link to="/terms" className="hover:text-slate-900 hover:underline">
                Terms
              </Link>
            </div>
            <div className="text-[11px] text-slate-500">
              {city.id === "default" ? "Lake Geneva Real Estate — Powered by Gina @properties" : city.site_name}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PageShell;
