import { NextRequest, NextResponse } from "next/server";
import { USER_AGENT, OVERPASS_CONFIG } from "@/lib/config";
import { parseNumberParam } from "@/lib/http";
import { withSecurityHeaders, isAllowedApiHost } from "@/lib/security";
import { checkRateLimit, rateLimitExceededResponse, getRateLimitHeaders } from "@/lib/rateLimit";
import {
  buildOverpassQuery,
  getPoiCategory,
  isPoiCategoryId,
  mapOverpassElements,
  MAX_BBOX_SPAN_DEG,
} from "@/lib/overpass";
import type { OverpassResponse } from "@/lib/overpass";
import type { MapPoi } from "@/lib/types";
import { parseBBox } from "@/lib/validation";

export const runtime = "nodejs";

// Rate limit: 5 requests per minute per IP (Overpass has strict limits)
const RATE_LIMIT_ENDPOINT = "pois";

/**
 * Fetch from Overpass with retry and fallback support
 */
async function fetchOverpass(
  query: string,
  signal?: AbortSignal
): Promise<OverpassResponse> {
  const endpoints = [OVERPASS_CONFIG.primary, ...OVERPASS_CONFIG.fallback];
  const timeout = OVERPASS_CONFIG.timeout * 1000; // Convert to ms
  const maxRetries = 2;
  
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    for (const endpoint of endpoints) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);
        
        const combinedSignal = signal || controller.signal;
        
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": USER_AGENT,
            Accept: "application/json",
          },
          body: `data=${encodeURIComponent(query)}`,
          cache: "no-store",
          signal: combinedSignal,
        });
        
        clearTimeout(timeoutId);
        
        if (!res.ok) {
          const errorText = await res.text().catch(() => "Unknown error");
          lastError = new Error(`Overpass error (${res.status}): ${errorText}`);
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
  
  throw lastError || new Error("All Overpass endpoints failed");
}

export async function GET(req: NextRequest) {
  // Rate limiting (strict for Overpass)
  // In development, use a unique identifier per request to avoid rate limiting
  const ip = process.env.NODE_ENV === 'production'
    ? (req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown")
    : `dev-${Date.now()}`; // Unique per request in dev to avoid rate limiting
  
  const rateLimit = checkRateLimit(RATE_LIMIT_ENDPOINT, ip);
  
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(RATE_LIMIT_ENDPOINT, ip);
  }

  const sp = req.nextUrl.searchParams;
  const categoryParam = sp.get("category");

  if (!isPoiCategoryId(categoryParam)) {
    return withSecurityHeaders(
      NextResponse.json(
        { error: "Invalid or missing category", pois: [] as MapPoi[] },
        { status: 400 },
      )
    );
  }

  const bbox = parseBBox({
    south: parseNumberParam(sp.get("south")),
    west: parseNumberParam(sp.get("west")),
    north: parseNumberParam(sp.get("north")),
    east: parseNumberParam(sp.get("east")),
  });

  if (!bbox) {
    return withSecurityHeaders(
      NextResponse.json(
        {
          error: `Invalid bbox (max span ${MAX_BBOX_SPAN_DEG}°)`,
          pois: [] as MapPoi[],
        },
        { status: 400 },
      )
    );
  }

  const category = getPoiCategory(categoryParam)!;
  const query = buildOverpassQuery(category, bbox);

  try {
    // Validate that we're only calling allowlisted hosts
    // Check the primary endpoint (the one we'll actually use)
    if (!isAllowedApiHost(OVERPASS_CONFIG.primary)) {
      throw new Error("Overpass endpoint not in allowlist");
    }
    
    const data = await fetchOverpass(query);
    const pois = mapOverpassElements(data, categoryParam);

    const response = withSecurityHeaders(
      NextResponse.json({
        pois,
        category: categoryParam,
        count: pois.length,
      })
    );
    
    // Add rate limit headers
    Object.entries(getRateLimitHeaders(RATE_LIMIT_ENDPOINT, ip)).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : "POI lookup failed";
    return withSecurityHeaders(
      NextResponse.json(
        { error: message, pois: [] as MapPoi[] },
        { status: 502 },
      )
    );
  }
}
