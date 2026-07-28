import { describe, expect, it, beforeEach } from "vitest";
import {
  checkRateLimit,
  getRateLimitHeaders,
  rateLimitExceededResponse,
  RATE_LIMITS,
} from "@/lib/rateLimit";

describe("Rate Limiting", () => {
  beforeEach(() => {
    // Reset rate limit store before each test
    // Note: In a real test environment, we'd need to mock the store
    // For now, we'll test the basic functionality
  });

  describe("RATE_LIMITS configuration", () => {
    it("has rate limits for all endpoints", () => {
      expect(RATE_LIMITS.search).toBeDefined();
      expect(RATE_LIMITS.reverse).toBeDefined();
      expect(RATE_LIMITS.route).toBeDefined();
      expect(RATE_LIMITS.pois).toBeDefined();
    });

    it("has reasonable limits", () => {
      expect(RATE_LIMITS.search.maxRequests).toBeGreaterThan(0);
      expect(RATE_LIMITS.search.maxRequests).toBeLessThanOrEqual(20);
      expect(RATE_LIMITS.search.windowMs).toBeGreaterThan(0);
    });
  });

  describe("checkRateLimit", () => {
    it("allows requests within limit", () => {
      const result = checkRateLimit("search", "test-ip");
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBeGreaterThanOrEqual(0);
      expect(result.resetAt).toBeGreaterThan(Date.now());
    });

    it("returns proper rate limit info", () => {
      const result = checkRateLimit("route", "test-ip-2");
      expect(result).toHaveProperty("allowed");
      expect(result).toHaveProperty("remaining");
      expect(result).toHaveProperty("resetAt");
      expect(typeof result.remaining).toBe("number");
      expect(typeof result.resetAt).toBe("number");
    });
  });

  describe("getRateLimitHeaders", () => {
    it("returns rate limit headers", () => {
      const headers = getRateLimitHeaders("search", "test-ip");
      expect(headers).toHaveProperty("X-RateLimit-Limit");
      expect(headers).toHaveProperty("X-RateLimit-Remaining");
      expect(headers).toHaveProperty("X-RateLimit-Reset");
      expect(parseInt(headers["X-RateLimit-Limit"])).toBeGreaterThan(0);
    });
  });

  describe("rateLimitExceededResponse", () => {
    it("returns 429 response with error message", async () => {
      const response = rateLimitExceededResponse("search", "test-ip");
      expect(response.status).toBe(429);
      
      const data = await response.json();
      expect(data).toHaveProperty("error");
      expect(data).toHaveProperty("retryAfter");
      expect(data.retryAfter).toBeGreaterThanOrEqual(0);
    });

    it("includes Retry-After header", async () => {
      const response = rateLimitExceededResponse("search", "test-ip");
      expect(response.headers.get("Retry-After")).not.toBeNull();
      expect(response.headers.get("X-RateLimit-Reset")).not.toBeNull();
    });
  });
});
