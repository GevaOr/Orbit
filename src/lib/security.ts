import { NextResponse } from "next/server";

/**
 * Security headers for API responses to prevent common web vulnerabilities.
 * Applied to all API routes to ensure consistent security posture.
 */
export function withSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-XSS-Protection", "0"); // Modern browsers don't need this
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "geolocation=(), microphone=(), camera=()");
  
  // Content Security Policy
  // Allow:
  // - self: own origin
  // - OpenStreetMap tile domains
  // - FOSSGIS OSRM endpoints
  // - Overpass API
  // - Nominatim
  // - Inline styles (for MapLibre)
  // - Data URIs (for map markers)
  response.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: blob: https://*.tile.openstreetmap.org https://*.openfreemap.org https://a.tile.openstreetmap.fr https://b.tile.openstreetmap.fr https://c.tile.openstreetmap.fr; " +
    "connect-src 'self' https://routing.openstreetmap.de https://overpass-api.de https://overpass.kumi.systems https://nominatim.openstreetmap.org https://nominatim.openstreetmap.fr; " +
    "font-src 'self'; " +
    "frame-ancestors 'none'; " +
    "form-action 'self'; " +
    "base-uri 'self'"
  );
  
  // Remove potentially dangerous headers
  response.headers.delete("X-Powered-By");
  response.headers.delete("Server");
  
  return response;
}

/**
 * Validate that a URL is from an allowlisted host to prevent SSRF.
 * Used for proxy endpoints that fetch from external services.
 */
export function isAllowlistedHost(url: string, allowlist: string[]): boolean {
  try {
    const parsed = new URL(url);
    return allowlist.some((host) => 
      parsed.hostname === host || parsed.hostname.endsWith(`.${host}`)
    );
  } catch {
    return false;
  }
}

/**
 * Allowlisted hosts for external API calls
 * These are the only hosts that API routes are allowed to call
 */
export const ALLOWLISTED_HOSTS: string[] = [
  // OSRM routing
  'routing.openstreetmap.de',
  'router.project-osrm.org',
  // Nominatim geocoding
  'nominatim.openstreetmap.org',
  'nominatim.openstreetmap.fr',
  // Overpass API
  'overpass-api.de',
  'overpass.kumi.systems',
  'maps.mail.ru',
  // Map tiles (for potential server-side rendering)
  'tile.openstreetmap.org',
  'tiles.openfreemap.org',
  'a.tile.openstreetmap.fr',
  'b.tile.openstreetmap.fr',
  'c.tile.openstreetmap.fr',
];

/**
 * Check if a URL is allowed for API proxy calls
 */
export function isAllowedApiHost(url: string): boolean {
  return isAllowlistedHost(url, ALLOWLISTED_HOSTS);
}