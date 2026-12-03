import { useState } from "react";
import { CheckCircle2, Newspaper } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { storyPath } from "@/lib/slug";
import { isAllowedStoryImage } from "@/lib/imagePolicy";

type TrustLabel = 'verified' | 'data_journalism' | 'sourced' | 'sponsored';

type StoryCardProps = {
  id?: string | undefined;
  title: string;
  summary: string | null;
  imageUrl: string | null;
  category: string | null;
  url: string | null;
  internalPath?: string | undefined;
  sponsored?: boolean | undefined;
  featured?: boolean | undefined; // New: for lead story styling
  priority?: boolean | undefined; // Hint that this is the LCP candidate
  geoTier?: number | null | undefined;
  geoLabel?: string | null | undefined;
  sourceType?: 'sourced' | 'data_journalism' | 'original_reporting' | 'sponsored' | 'user_submitted' | null | undefined;
  trustLabels?: TrustLabel[] | null | undefined;
  meta?: {
    time?: string | null | undefined;
    source?: string | null | undefined;
  } | undefined;
};

// Geo-tier label configuration - styled pills for visual clarity
const GEO_TIER_CONFIG = {
  1: { 
    label: 'Lake Geneva', 
    className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300 border-blue-200 dark:border-blue-800'
  },
  2: { 
    label: 'Walworth', 
    className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300 border-amber-200 dark:border-amber-800'
  },
  0: { 
    label: 'Wisconsin', 
    className: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
  },
} as const;

const getGeoInfo = (tier: number | null | undefined, label?: string | null) => {
  if (tier === 1) return { ...GEO_TIER_CONFIG[1], customLabel: label };
  if (tier === 2) return { ...GEO_TIER_CONFIG[2], customLabel: label };
  if (tier === 0) return { ...GEO_TIER_CONFIG[0], customLabel: label };
  return null;
};

// When there is no usable editorial image, let the headline carry the story.
// Generic stock photos can look like evidence of a local event that did not occur.
export const StoryCard = ({
  id,
  title,
  summary,
  imageUrl,
  category,
  url,
  internalPath,
  sponsored = false,
  featured = false,
  priority = false,
  geoTier,
  geoLabel,
  sourceType,
  trustLabels,
  meta,
}: StoryCardProps) => {
  const geoInfo = getGeoInfo(geoTier, geoLabel);
  const destination=internalPath||url;
  const external=!internalPath;
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const imgSrc = imageUrl && imageUrl !== failedImage && isAllowedStoryImage(imageUrl, category) ? imageUrl : null;
  const handleImageError = () => { if (imgSrc) setFailedImage(imgSrc); };
  
  // Determine trust badge to show (single, most important one)
  const isVerified = trustLabels?.includes('verified');
  const isDataJournalism = sourceType === 'data_journalism' || trustLabels?.includes('data_journalism');
  
  // Remove card border, add subtle image radius for warmth
  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-lg border border-[#e3ded2] bg-[#fffdf8] p-3 sm:p-4">
      {imgSrc && <div className={`relative overflow-hidden bg-stone-100 rounded-md ${featured ? 'aspect-[16/9] max-h-[320px]' : 'aspect-[2/1] max-h-[280px]'}`}>
        {destination ? (
          <a href={destination} target={external?"_blank":undefined} rel={external?"noopener noreferrer":undefined} className="block h-full w-full">
            <img
              src={imgSrc}
              alt=""
              width={1280}
              height={featured ? 720 : 640}
              className="h-full w-full object-cover object-center transition-transform duration-300 motion-safe:group-hover:scale-[1.02]"
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "auto"}
              decoding={priority ? "sync" : "async"}
              onError={handleImageError}
            />
          </a>
        ) : (
          <img
            src={imgSrc}
            alt=""
            width={1280}
            height={featured ? 720 : 640}
            className="h-full w-full object-cover object-center transition-transform duration-300 motion-safe:group-hover:scale-[1.02]"
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding={priority ? "sync" : "async"}
            onError={handleImageError}
          />
        )}
      </div>}

      <div className={`flex flex-1 flex-col gap-1.5 ${imgSrc ? "pt-3" : "pt-0"}`}>
        <div className="flex items-center gap-2 flex-wrap">
          {sponsored && (
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-amber-700">
              Sponsored
            </span>
          )}
          {/* Don't show Verified next to Sponsored to avoid implied endorsement */}
          {isVerified && !sponsored && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-green-700">
              <CheckCircle2 className="h-3 w-3" />
              Verified
            </span>
          )}
          {isDataJournalism && !isVerified && !sponsored && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700">
              <Newspaper className="h-3 w-3" />
              Based on Lake Geneva Eats data
            </span>
          )}
        </div>

        {destination ? (
          <a
            href={destination}
            target={external?"_blank":undefined}
            rel={external?"noopener noreferrer":undefined}
            className="block"
          >
            <h3
              className={`text-slate-900 group-hover:text-slate-600 transition-colors line-clamp-2 leading-[1.15] font-bold tracking-tight ${featured ? 'text-2xl sm:text-[28px]' : 'text-lg sm:text-xl'}`}
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              {title}
            </h3>
          </a>
        ) : (
          <h3
            className={`text-slate-900 line-clamp-2 leading-[1.15] font-bold tracking-tight ${featured ? 'text-2xl sm:text-[28px]' : 'text-lg sm:text-xl'}`}
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            {title}
          </h3>
        )}

        {summary && (
          <p className="mt-1.5 text-[14px] text-slate-600 line-clamp-2 leading-relaxed">
            {summary}
          </p>
        )}

        {(meta?.time || meta?.source || (geoInfo && geoTier !== 1)) && (
          <p className="mt-2 text-[12px] text-slate-500 flex items-center gap-x-1.5 flex-wrap">
            {/* Only show geo chip when it's an EXCEPTION (Walworth/Wisconsin), never default Lake Geneva */}
            {geoInfo && geoTier !== 1 && (
              <span className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider rounded-sm border ${geoInfo.className}`}>
                {geoInfo.customLabel || geoInfo.label}
              </span>
            )}
            {meta?.source && <span>{meta.source}</span>}
            {meta?.source && meta?.time && <span className="text-slate-500">·</span>}
            {meta?.time && <span>{meta.time}</span>}
          </p>
        )}
        {id && (
          <p className="mt-1 text-[11px] text-slate-500">
            <Link
              to={internalPath||storyPath(id, title)}
              className="hover:text-blue-700 hover:underline underline-offset-2"
              aria-label={`Permalink for "${title}"`}
            >
              {internalPath?"Read on Brief →":"Permalink"}
            </Link>
          </p>
        )}
      </div>
    </article>
  );
};
