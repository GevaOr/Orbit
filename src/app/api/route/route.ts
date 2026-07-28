import { NextRequest, NextResponse } from "next/server";
import { USER_AGENT } from "@/lib/config";
import { parseNumberParam } from "@/lib/http";
import { withSecurityHeaders, isAllowedApiHost } from "@/lib/security";
import { checkRateLimit, rateLimitExceededResponse, getRateLimitHeaders } from "@/lib/rateLimit";
import {
  buildOsrmUrl,
  isTravelMode,
  mapOsrmResponse,
  fetchOsrmRoute,
  type OsrmResponse,
} from "@/lib/osrm";
import { isValidLatLng } from "@/lib/validation";

export const runtime = "nodejs";

// Rate limit: 20 requests per minute per IP
const RATE_LIMIT_ENDPOINT = "route";

export async function GET(req: NextRequest) {
  // Rate limiting
  // In development, use a unique identifier per request to avoid rate limiting
  const ip = process.env.NODE_ENV === 'production'
    ? (req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown")
    : `dev-${Date.now()}`; // Unique per request in dev to avoid rate limiting
  
  const rateLimit = checkRateLimit(RATE_LIMIT_ENDPOINT, ip);
  
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(RATE_LIMIT_ENDPOINT, ip);
  }

  const sp = req.nextUrl.searchParams;
  const fromLat = parseNumberParam(sp.get("fromLat"));
  const fromLng = parseNumberParam(sp.get("fromLng"));
  const toLat = parseNumberParam(sp.get("toLat"));
  const toLng = parseNumberParam(sp.get("toLng"));
  const modeParam = sp.get("mode");

  if (
    fromLat == null ||
    fromLng == null ||
    toLat == null ||
    toLng == null ||
    !isTravelMode(modeParam)
  ) {
    return withSecurityHeaders(
      NextResponse.json(
        { error: "Missing or invalid from/to/mode params" },
        { status: 400 },
      )
    );
  }

  const from = { lat: fromLat, lng: fromLng };
  const to = { lat: toLat, lng: toLng };
  if (!isValidLatLng(from) || !isValidLatLng(to)) {
    return withSecurityHeaders(
      NextResponse.json(
        { error: "Coordinates out of range" },
        { status: 400 },
      )
    );
  }

  // Validate that the built URL uses an allowlisted host (SSRF protection)
  const url = buildOsrmUrl(modeParam, from, to);
  if (!isAllowedApiHost(url)) {
    return withSecurityHeaders(
      NextResponse.json(
        { error: "Invalid routing endpoint" },
        { status: 400 },
      )
    );
  }

  try {
    // Use the new fetch function with retry and fallback
    const data = await fetchOsrmRoute(modeParam, from, to, USER_AGENT);
    const route = mapOsrmResponse(data);
    
    if (!route) {
      return withSecurityHeaders(
        NextResponse.json({
          route: null,
          error: data.message || data.code || "No route found",
        })
      );
    }

    const response = withSecurityHeaders(
      NextResponse.json({ route, mode: modeParam })
    );
    
    // Add rate limit headers
    Object.entries(getRateLimitHeaders(RATE_LIMIT_ENDPOINT, ip)).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Routing failed";
    return withSecurityHeaders(
      NextResponse.json({ error: message, route: null }, { status: 502 })
    );
  }
}
