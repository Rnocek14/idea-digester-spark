import * as React from "react";
import { Link, NavLink, useLocation } from "@/lib/router-compat";
import { captureCampaign, validCampaign } from "@/lib/briefCampaigns";
import { format } from "date-fns";
import { LakeLine } from "@/components/LakeLine";
import { useCityConfig } from "@/hooks/useCityConfig";

const navItems = [
  { label: "Today", to: "/today" },
  { label: "What’s On", to: "/events" },
  { label: "Incidents", to: "/incidents" },
  { label: "Eats", to: "/eats" },
  { label: "Guides", to: "/guides" },
  { label: "Jobs", to: "/jobs" },
  { label: "Local Love", to: "/community/local-love" },
  { label: "Directory", to: "/directory" },
];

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
  const today = format(new Date(), "EEEE, MMMM d, yyyy");
  const shortDate = format(new Date(), "EEE, MMM d");
  const now = new Date();
  const volume = now.getFullYear() - 2024; // launched 2025 → Vol I
  const startOfYear = new Date(now.getFullYear(), 0, 0);
  const issueNo = Math.floor((now.getTime() - startOfYear.getTime()) / 86400000);
  const toRoman = (n: number) =>
    ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"][n] ?? String(n);
  const issueLine = `Vol. ${toRoman(volume)} · No. ${String(issueNo).padStart(3, "0")}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top header */}
      <header className="sticky top-0 z-30 relative bg-white/80 backdrop-blur-xs">
        {/* Top strip: date + tagline */}
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2 text-xs text-slate-500">
          <span className="flex items-baseline gap-2">
            <span className="hidden sm:inline">{today}</span>
            <span className="sm:hidden">{shortDate}</span>
            <span className="hidden md:inline text-slate-400">·</span>
            <span
              className="hidden md:inline text-[11px] uppercase tracking-[0.18em] text-[var(--shore-terracotta)]/80"
              style={{ fontFamily: "'Playfair Display', serif", letterSpacing: "0.14em" }}
            >
              {issueLine}
            </span>
          </span>
          <span
            className="hidden sm:inline text-[11px] uppercase tracking-[0.18em] text-slate-500"
            style={{ fontFamily: "'Playfair Display', serif", letterSpacing: "0.14em" }}
          >
            {city.theme.region_line}
          </span>
        </div>

        {/* Main nav */}
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 pb-3 pt-2">
          {/* Logo / brand */}
          <Link to="/" className="flex items-baseline gap-2 group">
            <span
              className="text-2xl tracking-tight text-slate-900 group-hover:text-[var(--lake-deep)] transition-colors leading-none"
              style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700 }}
            >
              {city.site_name}
            </span>
            <span className="hidden text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500 sm:inline">
              {city.theme.tagline}
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-4 text-xs font-medium text-slate-600 sm:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }: { isActive: boolean }) =>
                  [
                    "rounded-full px-3 py-1 transition-colors",
                    isActive
                      ? "bg-slate-900 text-white"
                      : "hover:bg-slate-100 hover:text-slate-900",
                  ].join(" ")
                }
              >
                {item.label}
              </NavLink>
            ))}
            {city.id==="default"&&<a href={signupHref} className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:text-blue-700">Get the Brief</a>}
          </nav>

          {/* Mobile nav – horizontally scrollable so all items remain reachable */}
          <nav className="flex items-center gap-2 overflow-x-auto text-xs font-medium text-slate-600 sm:hidden">
            {city.id==="default"&&<a href={signupHref} className="shrink-0 whitespace-nowrap rounded-full border border-slate-200 px-2 py-2 font-semibold text-slate-800">Get the Brief</a>}
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }: { isActive: boolean }) =>
                  [
                    "whitespace-nowrap rounded-full px-2 py-1",
                    isActive
                      ? "bg-slate-900 text-white"
                      : "hover:bg-slate-100 hover:text-slate-900",
                  ].join(" ")
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
        {city.theme.motif === "lake" && <LakeLine />}
      </header>

      {/* Main content */}
      <main className={fullWidth 
        ? "pb-10 pt-6" 
        : "mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-6 lg:px-8"
      }>
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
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
                Submit a Tip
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
              Lake Geneva Real Estate — Powered by Gina @properties
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PageShell;
