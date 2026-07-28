/**
 * Centralized configuration for external services.
 * All API endpoints and service URLs are defined here for easy maintenance.
 * 
 * For self-hosting, these can be overridden via environment variables.
 */

// ============================================================================
// Map Tile Providers
// ============================================================================

/**
 * Free map tile providers that don't require API keys.
 * Ordered by preference (fallback to next if first fails).
 */
export const MAP_TILE_PROVIDERS = [
  // OpenFreeMap - Liberty style (default, good contrast)
  { 
    id: 'openfreemap-liberty',
    url: 'https://tiles.openfreemap.org/styles/liberty',
    attribution: '<a href="https://openfreemap.org/" target="_blank">OpenFreeMap</a>',
    maxZoom: 20,
  },
  // OpenStreetMap standard tiles
  {
    id: 'osm-standard',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
  // OpenStreetMap French tiles (good fallback)
  {
    id: 'osm-fr',
    url: 'https://a.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap France | &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 20,
  },
] as const;

export type MapTileProvider = typeof MAP_TILE_PROVIDERS[number];

/**
 * Get the default map style URL
 */
export function getDefaultMapStyle(): string {
  return MAP_TILE_PROVIDERS[0].url;
}

/**
 * Get map attribution HTML
 */
export function getMapAttribution(): string {
  return MAP_TILE_PROVIDERS[0].attribution;
}

// ============================================================================
// Routing Services (OSRM)
// ============================================================================

/**
 * OSRM endpoints for different travel modes.
 * Using FOSSGIS instances which provide free foot/car/bike profiles.
 * 
 * Alternatives considered:
 * - project-osrm.org: Only hosts car profile (foot/bike return car times)
 * - osrm-backend: Self-hosted option
 * - GraphHopper: Free tier available but requires signup
 * - Valhalla: Open source, can self-host
 */
export const OSRM_CONFIG = {
  // Primary: FOSSGIS (Germany-based, reliable)
  primary: {
    walking: 'https://routing.openstreetmap.de/routed-foot/route/v1/driving',
    driving: 'https://routing.openstreetmap.de/routed-car/route/v1/driving',
    cycling: 'https://routing.openstreetmap.de/routed-bike/route/v1/driving',
  },
  // Fallback: Alternative OSRM instances
  fallback: {
    walking: 'https://router.project-osrm.org/route/v1/driving', // Note: returns car times for foot!
    driving: 'https://router.project-osrm.org/route/v1/driving',
    cycling: 'https://router.project-osrm.org/route/v1/driving',
  },
} as const;

// ============================================================================
// Geocoding Services (Nominatim)
// ============================================================================

/**
 * Nominatim instances for geocoding and reverse geocoding.
 * 
 * Alternatives considered:
 * - Photon: Open source, can self-host
 * - Pelias: Open source, can self-host
 * - Google Maps: Requires API key and credit card
 * - Mapbox: Requires API key and credit card
 */
export const NOMINATIM_CONFIG = {
  // Primary: OpenStreetMap Nominatim
  primary: 'https://nominatim.openstreetmap.org',
  // Fallback instances
  fallback: [
    'https://nominatim.openstreetmap.org',
    'https://nominatim.openstreetmap.fr',
  ],
  // Search parameters
  search: {
    format: 'jsonv2',
    addressdetails: '1',
    limit: '6',
    // Add country codes to bias results (optional)
    // countrycodes: 'us,ca,gb',
    // Bounding box to limit search area (optional)
    // viewbox: 'lon1,lat1,lon2,lat2',
  },
  reverse: {
    format: 'jsonv2',
    addressdetails: '1',
    zoom: '18',
  },
} as const;

// ============================================================================
// POI Services (Overpass)
// ============================================================================

/**
 * Overpass API instances for querying OpenStreetMap data.
 * 
 * Alternatives considered:
 * - Overpass Turbo: Has UI, but API has limits
 * - Self-hosted Overpass: Full control, no limits
 * - OSM API: Not suitable for complex queries
 */
export const OVERPASS_CONFIG = {
  // Primary: overpass-api.de (Germany-based, reliable)
  primary: 'https://overpass-api.de/api/interpreter',
  // Fallback instances
  fallback: [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  ],
  // Query parameters
  timeout: 30, // seconds
  maxPoiPerCategory: 60,
  maxBboxSpanDeg: 0.35, // ~35km at equator
} as const;

// ============================================================================
// Request Configuration
// ============================================================================

/**
 * Request timeouts and retry configuration
 */
export const REQUEST_CONFIG = {
  // Timeouts (milliseconds)
  timeout: {
    geocode: 10000, // 10 seconds
    reverse: 10000, // 10 seconds
    route: 15000, // 15 seconds
    pois: 30000, // 30 seconds (Overpass can be slow)
  },
  // Retry configuration
  retry: {
    maxAttempts: 2,
    baseDelay: 1000, // 1 second
    maxDelay: 5000, // 5 seconds
    backoffMultiplier: 2,
  },
  // Cache configuration
  cache: {
    enabled: true,
    ttl: {
      route: 5 * 60 * 1000, // 5 minutes
      geocode: 24 * 60 * 60 * 1000, // 24 hours
      reverse: 24 * 60 * 60 * 1000, // 24 hours
    },
    maxSize: 1000, // Maximum number of cached entries
  },
} as const;

// ============================================================================
// User Agent
// ============================================================================

/**
 * User agent string for identifying requests to OSM services.
 * Required by Nominatim and recommended by other OSM services.
 */
export const USER_AGENT =
  "OrbitApp/1.0 (+https://github.com/GevaOr/orbit) multi-destination travel tool";

// ============================================================================
// Feature Flags
// ============================================================================

/**
 * Feature flags for enabling/disabling experimental features
 */
export const FEATURE_FLAGS = {
  // Enable fallback to alternative services when primary fails
  enableServiceFallback: true,
  // Enable client-side caching of API responses
  enableClientCache: true,
  // Enable rate limiting on API routes
  enableRateLimiting: true,
  // Enable debug logging
  enableDebug: process.env.NODE_ENV === 'development',
} as const;
