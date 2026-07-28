import { formatDistance, formatDuration } from "./format";
import { REQUEST_CONFIG, OSRM_CONFIG } from "./config";
import type { LatLng, RouteMetrics, TravelMode } from "./types";

export type OsrmResponse = {
  code: string;
  message?: string;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry?: {
      coordinates: [number, number][];
    };
  }>;
};

export function getOsrmEndpoint(mode: TravelMode): string[] {
  const endpoints: string[] = [];

  const primary = OSRM_CONFIG.primary[mode.toLowerCase() as keyof typeof OSRM_CONFIG.primary];
  if (primary) endpoints.push(primary);

  const fallback = OSRM_CONFIG.fallback[mode.toLowerCase() as keyof typeof OSRM_CONFIG.fallback];
  if (fallback) endpoints.push(fallback);

  return endpoints;
}

export function isTravelMode(value: string | null): value is TravelMode {
  return value === "WALKING" || value === "DRIVING" || value === "CYCLING";
}


function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}


export function buildOsrmUrl(
  mode: TravelMode,
  from: LatLng,
  to: LatLng,
): string {
  // OSRM expects lon,lat
  const coords = `${from.lng},${from.lat};${to.lng},${to.lat}`;
  const endpoint = OSRM_CONFIG.primary[mode.toLowerCase() as keyof typeof OSRM_CONFIG.primary];
  return `${endpoint}/${coords}?overview=full&geometries=geojson`;
}


export async function fetchOsrmRoute(
  mode: TravelMode,
  from: LatLng,
  to: LatLng,
  userAgent: string,
  signal?: AbortSignal
): Promise<OsrmResponse> {
  const endpoints = getOsrmEndpoint(mode);
  const timeout = REQUEST_CONFIG.timeout.route;
  const maxRetries = REQUEST_CONFIG.retry.maxAttempts;
  const baseDelay = REQUEST_CONFIG.retry.baseDelay;
  const backoffMultiplier = REQUEST_CONFIG.retry.backoffMultiplier;
  
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {

    for (const endpoint of endpoints) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);
        

        const combinedSignal = signal || controller.signal;
        
        const coords = `${from.lng},${from.lat};${to.lng},${to.lat}`;
        const url = `${endpoint}/${coords}?overview=full&geometries=geojson`;
        
        const response = await fetch(url, {
          headers: {
            Accept: "application/json",
            "User-Agent": userAgent,
          },
          cache: "no-store",
          signal: combinedSignal,
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          const errorText = await response.text().catch(() => "Unknown error");
          lastError = new Error(`OSRM error (${response.status}): ${errorText}`);
          continue;
        }
        
        return await response.json();
        
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        continue;
      }
    }
    

    if (attempt < maxRetries) {
      const delay = baseDelay * Math.pow(backoffMultiplier, attempt);
      await sleep(delay);
    }
  }
  

  throw lastError || new Error("All OSRM endpoints failed");
}


export function mapOsrmResponse(data: OsrmResponse): RouteMetrics | null {
  if (data.code !== "Ok" || !data.routes?.[0]) return null;

  const r = data.routes[0];
  const path: LatLng[] = (r.geometry?.coordinates ?? []).map(([lng, lat]) => ({
    lat,
    lng,
  }));

  return {
    distanceMeters: Math.round(r.distance),
    distanceText: formatDistance(r.distance),
    durationSeconds: Math.round(r.duration),
    durationText: formatDuration(r.duration),
    path,
  };
}
