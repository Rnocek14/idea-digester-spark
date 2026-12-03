import { useEffect, useState } from "react";
import { Radio, Newspaper, CalendarDays, Compass } from "lucide-react";
import { TOWN_SECTIONS, type TownSection } from "@/lib/townExperience";

const icons = { live: Radio, latest: Newspaper, later: CalendarDays, explore: Compass };
const accents = { live: "#526d60", latest: "var(--brief-accent)", later: "#8b6541", explore: "var(--brief-ink)" };

export default function TownSectionNav({ active, onChange }: { active: TownSection; onChange: (section: TownSection) => void }) {
  const [ready,setReady] = useState(false);
  useEffect(() => setReady(true),[]);
  return (
    <nav data-ready={ready} id="town-sections" aria-label="Browse town sections" className="sticky top-0 z-20 -mx-4 mb-3 bg-brief-paper/95 px-4 py-1.5 backdrop-blur-sm sm:-mx-6 sm:px-6 xl:mx-0 xl:px-0">
      <div className="grid grid-cols-4 gap-1 rounded-xl border border-[#ded9cb] bg-[#fffdf8] p-1">
        {TOWN_SECTIONS.map(item => {
          const Icon = icons[item.key], selected = item.key === active;
          return <button type="button" key={item.key} aria-pressed={selected} aria-label={item.title} disabled={!ready} onClick={() => onChange(item.key)}
            className={"flex min-h-[55px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg border-b-2 px-1 py-1.5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brief-secondary " + (selected ? "bg-brief-selected font-semibold" : "border-transparent hover:bg-[#f3efe5]")}
            style={{ color: accents[item.key], ...(selected ? { borderBottomColor: accents[item.key] } : {}) }}>
            <span className="flex items-center justify-center gap-1 text-sm font-semibold"><Icon className="hidden h-4 w-4 shrink-0 sm:block" aria-hidden="true"/>{item.title}</span>
            <span className="text-[11px] leading-tight text-[#59655b] sm:text-xs">{item.subtitle}</span>
          </button>;
        })}
      </div>
    </nav>
  );
}
