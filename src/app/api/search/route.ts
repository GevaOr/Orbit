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
import { sanitizeSearchQuery } from "@/lib/validation";

export const runtime = "nodejs";

// Rate limit: 10 requests per minute per IP (Nominatim has strict limits)
const RATE_LIMIT_ENDPOINT = "search";

/**
 * Fetch from Nominatim with retry and fallback support
 */
async function fetchNominatimSearch(
  query: string,
  signal?: AbortSignal
): Promise<NominatimPlace[]> {
  const endpoints = [NOMINATIM_CONFIG.primary, ...NOMINATIM_CONFIG.fallback];
  const timeout = NOMINATIM_CONFIG.search.limit ? 
    parseInt(NOMINATIM_CONFIG.search.limit) * 1000 : 10000;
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
          q: query,
          addressdetails: "1",
          limit: "6",
        });
        
        const url = `${baseUrl}/search?${params.toString()}`;
        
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
        
        const data = await res.json();
        if (Array.isArray(data)) {
          return data;
        }
        
        lastError = new Error("Unexpected response format");
        continue;
        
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

  const q = sanitizeSearchQuery(req.nextUrl.searchParams.get("q"));
  if (!q) {
    return withSecurityHeaders(NextResponse.json({ results: [] as SearchResult[] }));
  }

  try {
    const data = await fetchNominatimSearch(q);
    
    if (!Array.isArray(data)) {
      return withSecurityHeaders(
        NextResponse.json(
          { error: "Unexpected search response", results: [] },
          { status: 502 },
        )
      );
    }

    const results: SearchResult[] = data.map((item) =>
      formatNominatimPlace(item),
    );

    const response = withSecurityHeaders(NextResponse.json({ results }));
    
    // Add rate limit headers
    Object.entries(getRateLimitHeaders(RATE_LIMIT_ENDPOINT, ip)).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Search failed";
    return withSecurityHeaders(
      NextResponse.json({ error: message, results: [] }, { status: 502 })
    );
  }
}
