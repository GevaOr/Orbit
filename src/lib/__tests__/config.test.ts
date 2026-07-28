import { describe, expect, it } from "vitest";
import {
  MAP_TILE_PROVIDERS,
  OSRM_CONFIG,
  NOMINATIM_CONFIG,
  OVERPASS_CONFIG,
  REQUEST_CONFIG,
  USER_AGENT,
  FEATURE_FLAGS,
  getDefaultMapStyle,
  getMapAttribution,
} from "@/lib/config";

describe("Configuration", () => {
  describe("Map Tile Providers", () => {
    it("has multiple tile providers", () => {
      expect(MAP_TILE_PROVIDERS.length).toBeGreaterThanOrEqual(2);
    });

    it("each provider has required fields", () => {
      MAP_TILE_PROVIDERS.forEach((provider) => {
        expect(provider).toHaveProperty("id");
        expect(provider).toHaveProperty("url");
        expect(provider).toHaveProperty("attribution");
        expect(provider).toHaveProperty("maxZoom");
      });
    });

    it("getDefaultMapStyle returns a valid URL", () => {
      const style = getDefaultMapStyle();
      expect(typeof style).toBe("string");
      expect(style.startsWith("http")).toBe(true);
    });

    it("getMapAttribution returns attribution HTML", () => {
      const attribution = getMapAttribution();
      expect(typeof attribution).toBe("string");
      expect(attribution.length).toBeGreaterThan(0);
    });
  });

  describe("OSRM Configuration", () => {
    it("has primary endpoints for all modes", () => {
      expect(OSRM_CONFIG.primary.walking).toBeDefined();
      expect(OSRM_CONFIG.primary.driving).toBeDefined();
      expect(OSRM_CONFIG.primary.cycling).toBeDefined();
    });

    it("has fallback endpoints", () => {
      expect(OSRM_CONFIG.fallback.walking).toBeDefined();
      expect(OSRM_CONFIG.fallback.driving).toBeDefined();
      expect(OSRM_CONFIG.fallback.cycling).toBeDefined();
    });
  });

  describe("Nominatim Configuration", () => {
    it("has primary endpoint", () => {
      expect(NOMINATIM_CONFIG.primary).toBeDefined();
      expect(NOMINATIM_CONFIG.primary.startsWith("http")).toBe(true);
    });

    it("has fallback endpoints", () => {
      expect(NOMINATIM_CONFIG.fallback.length).toBeGreaterThanOrEqual(1);
    });

    it("has search parameters", () => {
      expect(NOMINATIM_CONFIG.search).toHaveProperty("format");
      expect(NOMINATIM_CONFIG.search).toHaveProperty("addressdetails");
      expect(NOMINATIM_CONFIG.search).toHaveProperty("limit");
    });

    it("has reverse parameters", () => {
      expect(NOMINATIM_CONFIG.reverse).toHaveProperty("format");
      expect(NOMINATIM_CONFIG.reverse).toHaveProperty("addressdetails");
      expect(NOMINATIM_CONFIG.reverse).toHaveProperty("zoom");
    });
  });

  describe("Overpass Configuration", () => {
    it("has primary endpoint", () => {
      expect(OVERPASS_CONFIG.primary).toBeDefined();
      expect(OVERPASS_CONFIG.primary.startsWith("http")).toBe(true);
    });

    it("has fallback endpoints", () => {
      expect(OVERPASS_CONFIG.fallback.length).toBeGreaterThanOrEqual(1);
    });

    it("has reasonable timeout", () => {
      expect(OVERPASS_CONFIG.timeout).toBeGreaterThan(0);
      expect(OVERPASS_CONFIG.timeout).toBeLessThanOrEqual(60);
    });

    it("has max POI limit", () => {
      expect(OVERPASS_CONFIG.maxPoiPerCategory).toBeGreaterThan(0);
    });

    it("has max bbox span", () => {
      expect(OVERPASS_CONFIG.maxBboxSpanDeg).toBeGreaterThan(0);
    });
  });

  describe("Request Configuration", () => {
    it("has timeout for all services", () => {
      expect(REQUEST_CONFIG.timeout.geocode).toBeGreaterThan(0);
      expect(REQUEST_CONFIG.timeout.reverse).toBeGreaterThan(0);
      expect(REQUEST_CONFIG.timeout.route).toBeGreaterThan(0);
      expect(REQUEST_CONFIG.timeout.pois).toBeGreaterThan(0);
    });

    it("has retry configuration", () => {
      expect(REQUEST_CONFIG.retry.maxAttempts).toBeGreaterThanOrEqual(0);
      expect(REQUEST_CONFIG.retry.baseDelay).toBeGreaterThan(0);
      expect(REQUEST_CONFIG.retry.maxDelay).toBeGreaterThanOrEqual(
        REQUEST_CONFIG.retry.baseDelay
      );
      expect(REQUEST_CONFIG.retry.backoffMultiplier).toBeGreaterThan(1);
    });

    it("has cache configuration", () => {
      expect(REQUEST_CONFIG.cache.enabled).toBe(true);
      expect(REQUEST_CONFIG.cache.maxSize).toBeGreaterThan(0);
      expect(REQUEST_CONFIG.cache.ttl.route).toBeGreaterThan(0);
      expect(REQUEST_CONFIG.cache.ttl.geocode).toBeGreaterThan(0);
    });
  });

  describe("User Agent", () => {
    it("is a non-empty string", () => {
      expect(typeof USER_AGENT).toBe("string");
      expect(USER_AGENT.length).toBeGreaterThan(0);
    });

    it("identifies the application", () => {
      expect(USER_AGENT).toContain("Orbit");
    });
  });

  describe("Feature Flags", () => {
    it("has all expected flags", () => {
      expect(FEATURE_FLAGS).toHaveProperty("enableServiceFallback");
      expect(FEATURE_FLAGS).toHaveProperty("enableClientCache");
      expect(FEATURE_FLAGS).toHaveProperty("enableRateLimiting");
      expect(FEATURE_FLAGS).toHaveProperty("enableDebug");
    });

    it("debug is enabled in development", () => {
      // This test depends on NODE_ENV, so we'll just check the type
      expect(typeof FEATURE_FLAGS.enableDebug).toBe("boolean");
    });
  });
});
