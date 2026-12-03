import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "@/lib/router-compat";
import type { TownPhoto as TownPhotoData } from "@/lib/townAtmosphere";

/** Use only manifest entries with named sources. No stock substitute when a
 * photograph fails to load, and never suggest a dated photograph is live. */
export default function TownPhoto({ photo, masthead = false }: { photo: TownPhotoData; masthead?: boolean }) {
  const [failed, setFailed] = useState<string | null>(null);
  const available = failed !== photo.id;
  return (
    <figure data-town-photo={photo.id} className="min-w-0 overflow-hidden rounded-lg border border-[#ded9cb] bg-white">
      {available && <Link to={photo.path} aria-label={photo.linkLabel} className="block overflow-hidden bg-[#ece8dd]">
        <img src={photo.src} alt={photo.alt} width={photo.width} height={photo.height}
          className={masthead ? "h-[66px] w-full object-cover object-center sm:h-[106px]" : "aspect-[2.2/1] w-full object-cover object-center"}
          loading={masthead ? "eager" : "lazy"} decoding="async" fetchPriority={masthead ? "high" : "auto"}
          referrerPolicy="no-referrer" onError={() => setFailed(photo.id)}/>
      </Link>}
      <figcaption className={(masthead ? "px-1.5 py-1 text-[11px] leading-snug sm:px-3 sm:py-1.5 sm:text-xs" : "px-3 py-2 text-xs leading-relaxed") + " text-[#59655b]"}>
        <span className="block font-medium text-brief-accent">{photo.caption}</span>
        <span className="block text-[11px] leading-snug">
          <a href={photo.source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{photo.credit}</a>
          {" · "}<a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{photo.license}</a>
          {available ? " · display crop" : " · view original"}
        </span>
        {!masthead && <Link to={photo.path} className="mt-1 flex min-h-11 items-center justify-between gap-2 font-semibold text-brief-accent hover:underline">{photo.linkLabel}<ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true"/></Link>}
      </figcaption>
    </figure>
  );
}
