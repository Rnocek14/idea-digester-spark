import { useEffect, useRef } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { Link, NavLink, useLocation } from "@/lib/router-compat";
import { LakeLine } from "@/components/LakeLine";
import { useCityConfig } from "@/hooks/useCityConfig";
import { validCampaign } from "@/lib/briefCampaigns";

const primary = [
  { label: "Home", to: "/" },
  { label: "Events", to: "/events" },
  { label: "Local places", to: "/directory" },
  { label: "Community", to: "/community/local-love" },
];
const more = [
  { label: "Today’s briefing", to: "/today" },
  { label: "Food & drink", to: "/eats" },
  { label: "Live music", to: "/events?category=music" },
  { label: "Local alerts", to: "/incidents" },
  { label: "Local jobs", to: "/jobs" },
  { label: "Local offers", to: "/deals" },
  { label: "Community voices", to: "/community/voices" },
  { label: "Saved plans", to: "/saved" },
  { label: "Local guides", to: "/guides", pilotOnly: true },
  { label: "Real estate", to: "/market-report", pilotOnly: true },
];

export const PublicHeader = ({ signupHref }: { signupHref?: string }) => {
  const city = useCityConfig();
  const location = useLocation();
  const menu = useRef<HTMLDetailsElement>(null);
  const campaign = validCampaign(new URLSearchParams(location.search.replace(/^\?+/, "")).get("campaign"));
  const subscribe = signupHref || ("/" + (campaign ? "?campaign=" + campaign : "") + "#subscribe");
  useEffect(() => { if (menu.current) menu.current.open = false; }, [location.pathname, location.search]);

  return (
    <header className="relative z-30 border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex min-h-[60px] items-center justify-between gap-3 py-2">
          <Link to="/" className="min-w-0 font-display text-xl font-bold leading-tight tracking-tight text-slate-900 hover:text-[hsl(var(--lake-navy))] sm:text-2xl">{city.site_name}</Link>
          <div className="flex shrink-0 items-center gap-2">
            {city.id === "default" && <a href={subscribe} className="inline-flex min-h-11 items-center rounded-md px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:px-3 sm:text-sm">Get the Brief</a>}
            <Link to="/submit" className="inline-flex min-h-11 items-center gap-1 rounded-lg bg-slate-900 px-2.5 text-xs font-semibold text-white hover:bg-slate-700 sm:gap-2 sm:px-4 sm:text-sm"><Plus className="h-4 w-4 shrink-0" />Share<span className="hidden sm:inline"> something</span></Link>
          </div>
        </div>
        <nav aria-label="Main navigation" className="grid grid-cols-[.8fr_.9fr_1.2fr_1.2fr_.8fr] items-center gap-0.5 border-t border-slate-100 sm:flex sm:gap-5">
          {primary.map(item => <NavLink key={item.to} to={item.to} end={item.to === "/"} className={({isActive}) =>
            "flex min-h-11 items-center justify-center border-b-2 px-0.5 text-center text-xs font-semibold transition-colors sm:px-2 sm:text-sm " +
            (isActive ? "border-slate-900 text-slate-900" : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900")
          }>{item.label}</NavLink>)}
          <details ref={menu} className="relative">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-0.5 text-xs font-semibold text-slate-600 hover:text-slate-900 sm:text-sm [&::-webkit-details-marker]:hidden">More<ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /></summary>
            <div className="absolute right-0 top-full z-50 w-52 rounded-lg border border-slate-200 bg-white p-1 shadow-lg sm:left-0 sm:right-auto">
              {more.filter(item => !item.pilotOnly || city.id === "default").map(item => <Link key={item.to} to={item.to} onClick={() => { if (menu.current) menu.current.open = false; }} className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-slate-800 hover:bg-slate-100">{item.label}</Link>)}
            </div>
          </details>
        </nav>
      </div>
      {city.theme.motif === "lake" && <LakeLine />}
    </header>
  );
};
