import { useQuery } from "@tanstack/react-query";
import { useCityConfig } from "@/hooks/useCityConfig";
import { supabase } from "@/integrations/supabase/client";

/** Public, city-scoped discovery fields only. Never select owner contact details. */
export function useLocalPlaces(enabled = true) {
  const city = useCityConfig();
  return useQuery({
    queryKey: ["town-discovery-places", city.id],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from("business_profiles")
        .select("id,name,category,categories,address,description")
        .eq("city_id", city.id).eq("status", "active")
        .or("is_hidden.is.null,is_hidden.eq.false")
        .is("merged_into_id", null).order("id").limit(500);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
}
