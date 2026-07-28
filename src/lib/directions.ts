import type { LatLng, RouteMetrics, TravelMode } from "./types";
import { REQUEST_CONFIG } from "./config";

/** Bump when routing backend changes so stale wrong times aren't reused */
const CACHE_VERSION = "v2-fossgis";

/**
 * LRU Cache implementation for route metrics
 * Prevents unbounded memory growth
 */
class LruCache<K, V> {
  private cache = new Map<K, V>();
  private accessOrder = new Array<K>();
  private maxSize: number;
  
  constructor(maxSize: number = 1000) {
    this.maxSize = maxSize;
  }
  
  get(key: K): V | undefined {
    const value = this.cache.get(key);
    if (value !== undefined) {
      // Move to end (most recently used)
      const index = this.accessOrder.indexOf(key);
      if (index > -1) {
        this.accessOrder.splice(index, 1);
      }
      this.accessOrder.push(key);
      
      // Evict oldest if over capacity
      while (this.accessOrder.length > this.maxSize) {
        const oldest = this.accessOrder.shift()!;
        this.cache.delete(oldest);
      }
    }
    return value;
  }
  
  set(key: K, value: V): void {
    // Remove existing key from access order
    const index = this.accessOrder.indexOf(key);
    if (index > -1) {
      this.accessOrder.splice(index, 1);
    }
    
    this.cache.set(key, value);
    this.accessOrder.push(key);
    
    // Evict oldest if over capacity
    while (this.accessOrder.length > this.maxSize) {
      const oldest = this.accessOrder.shift()!;
      this.cache.delete(oldest);
    }
  }
  
  has(key: K): boolean {
    return this.cache.has(key);
  }
  
  delete(key: K): boolean {
    const index = this.accessOrder.indexOf(key);
    if (index > -1) {
      this.accessOrder.splice(index, 1);
    }
    return this.cache.delete(key);
  }
  
  clear(): void {
    this.cache.clear();
    this.accessOrder = [];
  }
  
  get size(): number {
    return this.cache.size;
  }
}

// Use configured cache size or default to 1000
const cacheMaxSize = REQUEST_CONFIG.cache.maxSize;
const memoryCache = new LruCache<string, RouteMetrics | null>(cacheMaxSize);

export function cacheKey(
  origin: LatLng,
  destination: LatLng,
  mode: TravelMode,
  departureTime?: Date,
): string {
  return [
    CACHE_VERSION,
    origin.lat.toFixed(5),
    origin.lng.toFixed(5),
    destination.lat.toFixed(5),
    destination.lng.toFixed(5),
    mode,
    departureTime?.getTime(),
  ].join("|");
}

export function clearRouteCache(): void {
  memoryCache.clear();
}

/**
 * Get cache statistics for debugging
 */
export function getCacheStats() {
  return {
    size: memoryCache.size,
    maxSize: cacheMaxSize,
  };
}

/**
 * Fetch a single origin→destination route via our OSRM proxy.
 * Fully free — no API key. Uses FOSSGIS foot/car/bike profiles.
 * 
 * Includes retry logic and proper error handling.
 */
export async function fetchRoute(
  origin: LatLng,
  destination: LatLng,
  mode: TravelMode,
  signal?: AbortSignal,
  departureTime?: Date
): Promise<RouteMetrics | null> {
  const key = cacheKey(origin, destination, mode, departureTime);
  
  // Check cache first
  if (memoryCache.has(key)) {
    return memoryCache.get(key) ?? null;
  }

  const params = new URLSearchParams({
    fromLat: String(origin.lat),
    fromLng: String(origin.lng),
    toLat: String(destination.lat),
    toLng: String(destination.lng),
    mode,
  });
  
  if (departureTime) {
    params.set('time', String(departureTime.getTime()));
  }

  const maxRetries = REQUEST_CONFIG.retry.maxAttempts;
  const baseDelay = REQUEST_CONFIG.retry.baseDelay;
  const backoffMultiplier = REQUEST_CONFIG.retry.backoffMultiplier;
  
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(
        () => controller.abort(),
        REQUEST_CONFIG.timeout.route
      );
      
      // Combine signals
      const combinedSignal = signal || controller.signal;
      
      const res = await fetch(`/api/route?${params.toString()}`, {
        signal: combinedSignal,
      });
      
      clearTimeout(timeoutId);
      
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          route?: RouteMetrics | null;
          error?: string;
        } | null;
        lastError = new Error(data?.error || `Routing failed (${res.status})`);
        
        if (attempt < maxRetries) {
          const delay = baseDelay * Math.pow(backoffMultiplier, attempt);
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        throw lastError;
      }

      const data = (await res.json().catch(() => null)) as {
        route?: RouteMetrics | null;
        error?: string;
      } | null;

      const route = data?.route ?? null;
      memoryCache.set(key, route);
      return route;
      
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      
      if (attempt < maxRetries) {
        const delay = baseDelay * Math.pow(backoffMultiplier, attempt);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      throw lastError;
    }
  }
  
  // Should not reach here, but just in case
  throw lastError || new Error("Route fetch failed after all retries");
}

export async function fetchRoutesForModes(
  origin: LatLng,
  destination: LatLng,
  modes: TravelMode[],
  signal?: AbortSignal,
  departureTime?: Date,
): Promise<Partial<Record<TravelMode, RouteMetrics | null>>> {
  const results = await Promise.all(
    modes.map(async (mode) => {
      try {
        const metrics = await fetchRoute(origin, destination, mode, signal, departureTime);
        return [mode, metrics] as const;
      } catch (err) {
        // Don't treat AbortError as a failure - just return null
        if (err instanceof Error && err.name === "AbortError") {
          return [mode, null] as const;
        }
        return [mode, null] as const;
      }
    }),
  );

  return Object.fromEntries(results);
}
