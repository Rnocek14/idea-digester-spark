import { useEffect, useState } from "react";
import { useCityConfig } from "@/hooks/useCityConfig";
import { incidentListingState } from "@/lib/briefEditorial";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@/lib/router-compat";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Flame, Car, CloudLightning, Shield, Zap, ChevronRight, Construction, TrafficCone, Cone } from "lucide-react";
import QuickReportIncident from "./QuickReportIncident";

type IncidentUpdate = {
  is_verified: boolean;
};

type IncidentRaw = {
  id: string;
  slug: string;
  title: string;
  status: string;
  updated_at: string;
  incident_type: string;
  location: string | null;
  incident_updates: IncidentUpdate[];
};

type Incident = {
  id: string;
  slug: string;
  title: string;
  status: string;
  updated_at: string;
  incident_type: string;
  location: string | null;
  hasUnverified: boolean;
};

// Keywords that indicate Lake Geneva coverage area
const LOCAL_KEYWORDS = [
  'lake geneva', 'williams bay', 'fontana', 'geneva lake', 'walworth county',
  'walworth', 'elkhorn', 'delavan', 'como', 'darien', 'whitewater', 'east troy',
  'lyons', 'bloomfield', 'sharon', 'linn', 'highway 50', 'hwy 50', 'highway 12',
  'hwy 12', 'us-12', 'highway 67', 'hwy 67', 'highway 120', 'hwy 120'
];

// Keywords that indicate NON-local incidents (should be excluded)
const NON_LOCAL_KEYWORDS = [
  'milwaukee', 'kenosha', 'racine', 'madison', 'waukesha', 'janesville',
  'beloit', 'chicago', 'rockford', 'green bay', 'brookfield', 'wauwatosa',
  'minneapolis', 'minnesota', 'illinois', 'indiana', 'iowa', 'michigan'
];

// Check if an incident is local to Lake Geneva area - STRICT MODE
function isLocalIncident(title: string, location: string | null): boolean {
  const titleLower = title.toLowerCase();
  const locationLower = (location || '').toLowerCase();

  // A structured local location can accompany a regional NWS office name.
  if (LOCAL_KEYWORDS.some(keyword => locationLower.includes(keyword))) return true;
  const hasNonLocalKeyword = NON_LOCAL_KEYWORDS.some(keyword => titleLower.includes(keyword));
  if (hasNonLocalKeyword) return false;

  // Priority 2: Community quick reports come from the local report form; their
  // locations ("Downtown / Main St") carry no gazetteer keyword, so pass them through.
  if (titleLower.startsWith('community report')) return true;

  // Priority 3: If location field explicitly mentions local areas, it's local
  const locationHasLocal = LOCAL_KEYWORDS.some(keyword => locationLower.includes(keyword));
  if (locationHasLocal) return true;

  // Priority 4: Check for local keywords in title
  const titleHasLocal = LOCAL_KEYWORDS.some(keyword => titleLower.includes(keyword));
  if (titleHasLocal) return true;

  // STRICT MODE: If no positive local signal found, exclude it
  // This prevents ambiguous/unknown incidents from appearing
  return false;
}

const typeIcons: Record<string, React.ReactNode> = {
  accident: <Car className="h-3.5 w-3.5" />,
  fire: <Flame className="h-3.5 w-3.5" />,
  weather: <CloudLightning className="h-3.5 w-3.5" />,
  police: <Shield className="h-3.5 w-3.5" />,
  utility: <Zap className="h-3.5 w-3.5" />,
  road_closure: <Construction className="h-3.5 w-3.5" />,
  construction: <Construction className="h-3.5 w-3.5" />,
  hazard: <TrafficCone className="h-3.5 w-3.5" />,
  traffic: <Car className="h-3.5 w-3.5" />,
  other: <AlertTriangle className="h-3.5 w-3.5" />,
};

/** Status colors for the inline dot. Emoji are never used as UI chrome here. */
const statusDotColors: Record<string, string> = {
  active: "bg-red-500",
  developing: "bg-orange-500",
  monitoring: "bg-amber-500",
  resolved: "bg-green-600",
};

type LiveIncidentsSidebarProps = {
  onHide?: (() => void) | undefined;
  showCloseButton?: boolean | undefined;
};

/** Both Right Now surfaces use the same city-scoped listing and status. */
export function useIncidentStatus() {
  const { id: cityId } = useCityConfig();
  const query = useQuery({
    queryKey: ["incidents-sidebar", cityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("incidents")
        .select(`
          id,
          slug,
          title,
          status,
          updated_at,
          incident_type,
          location,
          incident_updates (
            is_verified
          )
        `)
        .eq("city_id", cityId)
        .in("status", ["active", "developing", "monitoring"])
        .order("status", { ascending: true })
        .order("updated_at", { ascending: false })
        .limit(50); // Filter the local listings before choosing the visible five.

      if (error) throw error;
      
      // Map and filter to only local incidents
      return ((data as IncidentRaw[]) || [])
        .filter(incident => cityId !== "default" || isLocalIncident(incident.title, incident.location))
        .slice(0, 5) // Take top 5 after filtering
        .map((incident) => {
          const updates = incident.incident_updates || [];
          const hasUnverified = updates.some((u) => u.is_verified === false);
          return {
            id: incident.id,
            slug: incident.slug,
            title: incident.title,
            status: incident.status,
            updated_at: incident.updated_at,
            incident_type: incident.incident_type,
            location: incident.location,
            hasUnverified,
          };
        });
    },
    refetchInterval: 30000,
    staleTime: 30000,
    retry: 1,
  });
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((tick) => tick + 1), 30000);
    return () => clearInterval(timer);
  }, []);
  return { ...query, presentation: incidentListingState(query.data, query.isError, query.dataUpdatedAt) };
}

export default function LiveIncidentsSidebar({ onHide, showCloseButton = false }: LiveIncidentsSidebarProps) {
  const { id: cityId } = useCityConfig();
  const { data: incidents, presentation } = useIncidentStatus();
  const { data: recentResolved, isSuccess: historyAvailable, isError: historyError } = useQuery({
    queryKey: ["incidents-sidebar-resolved", cityId],
    queryFn: async () => {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from("incidents")
        .select("id, slug, title, location, resolved_at")
        .eq("city_id", cityId)
        .eq("status", "resolved")
        .gte("resolved_at", sevenDaysAgo)
        .order("resolved_at", { ascending: false })
        .limit(20);

      if (error) throw error;
      return (data || []).filter((i) => cityId !== "default" || isLocalIncident(i.title, i.location));
    },
    refetchInterval: 5 * 60 * 1000,
  });

  const hasIncidents = incidents && incidents.length > 0;
  const hasActive = presentation === "active";
  const hasMonitoring = presentation === "monitoring";
  const resolvedCount = recentResolved?.length ?? 0;
  const latestResolved = recentResolved?.[0];

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);

    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    return `${diffHours}h ago`;
  };

  const formatResolvedAt = (dateString: string | null) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const diffHours = Math.floor((Date.now() - date.getTime()) / 3600000);
    if (diffHours < 1) return "in the last hour";
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return diffDays === 1 ? "yesterday" : `${diffDays} days ago`;
  };

  return (
    <Card className={hasActive ? "border-red-200 bg-red-50/50 dark:border-red-900 dark:bg-red-950/20" : hasMonitoring ? "border-amber-200 bg-amber-50/30" : "border-slate-200 bg-stone-50/30"}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            {hasActive ? (
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            ) : (
              <span className={`w-2 h-2 rounded-full ${hasMonitoring ? "bg-amber-500" : "bg-slate-400"}`} />
            )}
            {hasActive || hasMonitoring ? "Live Incidents" : "Community Status"}
          </CardTitle>
          {showCloseButton && onHide && (
            <button
              onClick={onHide}
              className="text-muted-foreground hover:text-foreground text-xs px-1.5 py-0.5 rounded-sm hover:bg-accent transition-colors"
              aria-label="Hide incidents sidebar"
            >
              ×
            </button>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {presentation === "unavailable" && (
          <p role="status" className="mb-3 text-sm text-amber-800">
            Current incident listings are unavailable. {hasIncidents ? "Previously listed reports are shown below." : "Check official local alerts for current conditions."}
          </p>
        )}
        {!hasIncidents ? (
          <div className="mb-3 space-y-1.5">
            {presentation === "checking" && <p className="text-sm text-slate-600">Checking incident listings…</p>}
            {presentation === "none" && <p className="text-sm text-slate-700 font-medium">No current incidents listed</p>}
            {presentation === "none" && historyAvailable && !historyError && (resolvedCount > 0 ? (
              <>
                <div className="text-[11px] text-muted-foreground">
                  Last 7 days: {resolvedCount} incident{resolvedCount === 1 ? "" : "s"}, all resolved
                </div>
                {latestResolved && (
                  <Link
                    to={`/incidents/${latestResolved.slug}`}
                    className="block text-[11px] text-muted-foreground hover:text-foreground hover:underline"
                  >
                    Most recent: {latestResolved.title} — resolved {formatResolvedAt(latestResolved.resolved_at)}
                  </Link>
                )}
              </>
            ) : (
              <div className="text-[11px] text-muted-foreground">
                No resolved reports listed in the past 7 days
              </div>
            ))}
            <p className="text-[11px] text-muted-foreground">Listings may not include every local incident.</p>
            <Link
              to="/incidents"
              className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
            >
              View incident history
              <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
        ) : (
          <div className="space-y-2 mb-2">
            {incidents.map((incident) => (
              <Link
                key={incident.id}
                to={`/incidents/${incident.slug}`}
                className="block rounded-md hover:bg-accent/50 px-2 py-1.5 -mx-2 transition-colors"
              >
                <div className="flex items-start gap-2">
                  <span className="text-muted-foreground mt-0.5">
                    {typeIcons[incident.incident_type] || typeIcons["other"]}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium leading-tight line-clamp-2">
                      <span
                        aria-hidden
                        className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle ${
                          statusDotColors[incident.status] ?? "bg-muted-foreground"
                        }`}
                      />
                      {incident.title}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[11px] text-muted-foreground">
                        Updated {formatTimeAgo(incident.updated_at)}
                      </span>
                      {incident.hasUnverified && (
                        <span className="inline-flex items-center rounded-full bg-amber-50 px-1.5 py-0.5 text-[9px] font-medium text-amber-700 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800">
                          Unconfirmed
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
            
            <Link
              to="/incidents"
              className="flex items-center justify-center gap-1 text-xs text-primary hover:underline pt-2"
            >
              View all incidents
              <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
        )}

        <QuickReportIncident />
      </CardContent>
    </Card>
  );
}
