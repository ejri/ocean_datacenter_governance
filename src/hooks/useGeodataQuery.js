import { useQuery } from "@tanstack/react-query";
import { fetchGeodataBundle } from "../api/fetchGeodataBundle";

function cacheKey(lat, lng) {
  return `odcg_geodata_${lat.toFixed(4)}_${lng.toFixed(4)}`;
}

async function fetchGeodataWithRecovery(lat, lng) {
  try {
    const data = await fetchGeodataBundle(lat, lng);
    const at = data.fetched_at || new Date().toISOString();
    try {
      localStorage.setItem(cacheKey(lat, lng), JSON.stringify({ at, payload: data }));
    } catch {
      /* quota */
    }
    return { data, fromCache: false, lastOkAt: at, err: "" };
  } catch (e) {
    try {
      const raw = localStorage.getItem(cacheKey(lat, lng));
      if (raw) {
        const { at, payload } = JSON.parse(raw);
        return {
          data: payload,
          fromCache: true,
          lastOkAt: at,
          err: e.message || "Live fetch failed — showing cached snapshot.",
        };
      }
    } catch {
      /* ignore */
    }
    throw e;
  }
}

/**
 * Live environmental bundle with TanStack Query polling (5–15 min clamp) + offline cache.
 */
export function useGeodataQuery(lat, lng, pollMinutes = 8) {
  const intervalMs = Math.min(Math.max(pollMinutes, 5), 15) * 60 * 1000;

  return useQuery({
    queryKey: ["geodata", lat, lng],
    queryFn: () => fetchGeodataWithRecovery(lat, lng),
    staleTime: 60 * 1000,
    gcTime: 1000 * 60 * 60 * 6,
    refetchInterval: intervalMs,
    refetchIntervalInBackground: false,
    retry: 1,
  });
}
