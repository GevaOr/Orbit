import { NextRequest, NextResponse } from "next/server";
import { USER_AGENT, NOMINATIM_CONFIG } from "@/lib/config";
import { parseNumberParam } from "@/lib/http";
import { withSecurityHeaders, isAllowedApiHost } from "@/lib/security";
import { checkRateLimit, rateLimitExceededResponse, getRateLimitHeaders } from "@/lib/rateLimit";
import {
  formatNominatimPlace,
  type NominatimPlace,
} from "@/lib/nominatim";
import type { SearchResult } from "@/lib/types";
import { isValidLatLng, sanitizePreferredName } from "@/lib/validation";

export const runtime = "nodejs";

type NominatimReverse = NominatimPlace & { error?: string };

// Rate limit: 10 requests per minute per IP (Nominatim has strict limits)
const RATE_LIMIT_ENDPOINT = "reverse";

/**
 * Fetch from Nominatim reverse geocoding with retry and fallback support
 */
async function fetchNominatimReverse(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<NominatimReverse> {
  const endpoints = [NOMINATIM_CONFIG.primary, ...NOMINATIM_CONFIG.fallback];
  const timeout = 10000; // 10 seconds
  const maxRetries = 2;
  
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    for (const baseUrl of endpoints) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);
        
        const combinedSignal = signal || controller.signal;
        
        const params = new URLSearchParams({
          format: "jsonv2",
          lat: String(lat),
          lon: String(lng),
          addressdetails: "1",
          zoom: "18",
        });
        
        const url = `${baseUrl}/reverse?${params.toString()}`;
        
        // Validate host
        if (!isAllowedApiHost(url)) {
          continue; // Skip non-allowlisted hosts
        }
        
        const res = await fetch(url, {
          headers: {
            "User-Agent": USER_AGENT,
            Accept: "application/json",
          },
          cache: "no-store",
          signal: combinedSignal,
        });
        
        clearTimeout(timeoutId);
        
        if (!res.ok) {
          const errorText = await res.text().catch(() => "Unknown error");
          lastError = new Error(`Nominatim error (${res.status}): ${errorText}`);
          continue; // Try next endpoint
        }
        
        return await res.json();
        
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        continue; // Try next endpoint
      }
    }
    
    // Wait before retrying all endpoints
    if (attempt < maxRetries) {
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }
  
  throw lastError || new Error("All Nominatim endpoints failed");
}

export async function GET(req: NextRequest) {
  // Rate limiting (strict for Nominatim)
  // In development, use a unique identifier per request to avoid rate limiting
  const ip = process.env.NODE_ENV === 'production'
    ? (req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown")
    : `dev-${Date.now()}`; // Unique per request in dev to avoid rate limiting
  
  const rateLimit = checkRateLimit(RATE_LIMIT_ENDPOINT, ip);
  
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(RATE_LIMIT_ENDPOINT, ip);
  }

  const lat = parseNumberParam(req.nextUrl.searchParams.get("lat"));
  const lng = parseNumberParam(req.nextUrl.searchParams.get("lng"));
  const preferredName = sanitizePreferredName(
    req.nextUrl.searchParams.get("name"),
  );

  if (lat == null || lng == null) {
    return withSecurityHeaders(
      NextResponse.json(
        { error: "lat and lng are required" },
        { status: 400 },
      )
    );
  }

  const location = { lat, lng };
  if (!isValidLatLng(location)) {
    return withSecurityHeaders(
      NextResponse.json(
        { error: "Coordinates out of range" },
        { status: 400 },
      )
    );
  }

  try {
    const data = await fetchNominatimReverse(lat, lng);
    
    if (data.error || !data.display_name) {
      const fallback: SearchResult = {
        placeId: `pin_${lat.toFixed(5)}_${lng.toFixed(5)}`,
        name: preferredName || "Dropped pin",
        address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        location,
      };
      const response = withSecurityHeaders(NextResponse.json({ result: fallback }));
      
      // Add rate limit headers
      Object.entries(getRateLimitHeaders(RATE_LIMIT_ENDPOINT, ip)).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    const result = formatNominatimPlace(data, {
      preferredName,
      // Keep the clicked point so the pin stays where the user clicked
      location,
    });

    const response = withSecurityHeaders(NextResponse.json({ result }));
    
    // Add rate limit headers
    Object.entries(getRateLimitHeaders(RATE_LIMIT_ENDPOINT, ip)).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Reverse geocode failed";
    return withSecurityHeaders(
      NextResponse.json({ error: message }, { status: 502 })
    );
  }
}