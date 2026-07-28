import { describe, expect, it } from "vitest";
import {
  isValidLatLng,
  MAX_SEARCH_QUERY_LENGTH,
  sanitizePreferredName,
  sanitizeSearchQuery,
} from "@/lib/validation";

describe("isValidLatLng", () => {
  it("accepts normal coordinates", () => {
    expect(isValidLatLng({ lat: 32.08, lng: 34.78 })).toBe(true);
  });

  it("rejects out-of-range values", () => {
    expect(isValidLatLng({ lat: 91, lng: 0 })).toBe(false);
    expect(isValidLatLng({ lat: 0, lng: 200 })).toBe(false);
  });
});

describe("sanitizeSearchQuery", () => {
  it("rejects short queries", () => {
    expect(sanitizeSearchQuery("a")).toBeNull();
    expect(sanitizeSearchQuery("  ")).toBeNull();
  });

  it("trims and strips control characters", () => {
    expect(sanitizeSearchQuery("  cafe\u0000x  ")).toBe("cafex");
  });

  it("caps overly long queries", () => {
    const long = "x".repeat(MAX_SEARCH_QUERY_LENGTH + 50);
    expect(sanitizeSearchQuery(long)?.length).toBe(MAX_SEARCH_QUERY_LENGTH);
  });
});

describe("sanitizePreferredName", () => {
  it("returns undefined for empty names", () => {
    expect(sanitizePreferredName("   ")).toBeUndefined();
  });

  it("keeps a normal label", () => {
    expect(sanitizePreferredName("Dizengoff Square")).toBe("Dizengoff Square");
  });
});
