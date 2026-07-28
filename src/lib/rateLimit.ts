/**
 * Simple in-memory rate limiter for API routes.
 * Uses a sliding window algorithm to track requests per IP.
 * 
 * Note: In production with multiple instances, use Redis or a dedicated service.
 * For serverless (Vercel/Next.js), this provides basic protection.
 */

const DEFAULT_WINDOW_MS = 60 * 1000; // 1 minute
const DEFAULT_MAX_REQUESTS = 30; // requests per window

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

/**
 * Clean up expired entries periodically to prevent memory leaks
 */
function cleanupExpired() {
  const now = Date.now();
  for (const [key, entry] of rateLimitStore.entries()) {
    if (now >= entry.resetAt) {
      rateLimitStore.delete(key);
    }
  }
}

// Clean up every 5 minutes
setInterval(cleanupExpired, 5 * 60 * 1000);

/**
 * Rate limit configuration for different endpoints
 * 
 * Note: In development mode (NODE_ENV !== 'production'), rate limits are disabled
 * to allow for easier testing. In production, these limits help prevent abuse
 * of the free OSM services.
 */
export const RATE_LIMITS = {
  // Search and reverse geocoding (Nominatim has strict limits: 1 req/sec)
  // We use 10/min to be safe and allow for some burst
  search: { windowMs: 60 * 1000, maxRequests: 10 },
  reverse: { windowMs: 60 * 1000, maxRequests: 10 },
  // Routing (OSRM is more lenient)
  route: { windowMs: 60 * 1000, maxRequests: 30 },
  // POI queries (Overpass has limits, but can handle more)
  // Increased from 5 to 15 for better UX
  pois: { windowMs: 60 * 1000, maxRequests: 15 },
} as const;

/**
 * Check if rate limiting is enabled (disabled in development)
 * 
 * Note: We check both NODE_ENV and a specific flag for flexibility
 */
export function isRateLimitingEnabled(): boolean {
  // Disable rate limiting in development and test environments
  // Also allow explicit override via DISABLE_RATE_LIMITING flag
  if (process.env.NODE_ENV !== 'production') {
    return false;
  }
  if (process.env.DISABLE_RATE_LIMITING === 'true') {
    return false;
  }
  return true;
}

type EndpointName = keyof typeof RATE_LIMITS;

/**
 * Check if a request should be rate limited
 * Returns { allowed: boolean, remaining: number, resetAt: number }
 * 
 * Note: In development mode, rate limiting is disabled to allow for easier testing.
 */
export function checkRateLimit(
  endpoint: EndpointName,
  identifier: string = 'global'
): { allowed: boolean; remaining: number; resetAt: number } {
  const config = RATE_LIMITS[endpoint];
  const now = Date.now();
  const key = `${endpoint}:${identifier}`;
  
  // Disable rate limiting in development for easier testing
  if (!isRateLimitingEnabled()) {
    return { allowed: true, remaining: config.maxRequests, resetAt: now + config.windowMs };
  }
  
  // Clean up periodically
  if (Math.random() < 0.01) { // 1% chance to clean up on each request
    cleanupExpired();
  }
  
  const entry = rateLimitStore.get(key);
  
  if (!entry || now >= entry.resetAt) {
    // New window
    rateLimitStore.set(key, {
      count: 1,
      resetAt: now + config.windowMs,
    });
    return { allowed: true, remaining: config.maxRequests - 1, resetAt: now + config.windowMs };
  }
  
  // Existing window
  if (entry.count >= config.maxRequests) {
    return { allowed: false, remaining: 0, resetAt: entry.resetAt };
  }
  
  // Increment count
  entry.count++;
  rateLimitStore.set(key, entry);
  
  return { 
    allowed: true, 
    remaining: config.maxRequests - entry.count, 
    resetAt: entry.resetAt 
  };
}

/**
 * Get rate limit headers for response
 */
export function getRateLimitHeaders(
  endpoint: EndpointName,
  identifier: string = 'global'
): Record<string, string> {
  const { remaining, resetAt } = checkRateLimit(endpoint, identifier);
  return {
    'X-RateLimit-Limit': String(RATE_LIMITS[endpoint].maxRequests),
    'X-RateLimit-Remaining': String(remaining),
    'X-RateLimit-Reset': String(Math.ceil(resetAt / 1000)),
  };
}

/**
 * Create a rate limited response
 * In development mode, this will never be called as rate limiting is disabled.
 */
export function rateLimitExceededResponse(
  endpoint: EndpointName,
  identifier: string = 'global'
) {
  const { resetAt } = checkRateLimit(endpoint, identifier);
  const retryAfter = Math.ceil((resetAt - Date.now()) / 1000);
  
  return new Response(
    JSON.stringify({
      error: `Rate limit exceeded. Please try again in ${retryAfter} seconds.`,
      retryAfter,
    }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': String(Math.max(retryAfter, 1)),
        'X-RateLimit-Reset': String(Math.ceil(resetAt / 1000)),
      },
    }
  );
}
