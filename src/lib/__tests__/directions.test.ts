import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cacheKey,
  clearRouteCache,
  fetchRoute,
  fetchRoutesForModes,
} from "@/lib/directions";
import type { RouteMetrics } from "@/lib/types";

const origin = { lat: 32.1, lng: 34.8 };
const destination = { lat: 32.2, lng: 34.9 };

const sampleRoute: RouteMetrics = {
  distanceMeters: 1000,
  distanceText: "1.0 km",
  durationSeconds: 600,
  durationText: "10 min",
  path: [origin, destination],
};

afterEach(() => {
  clearRouteCache();
  vi.unstubAllGlobals();
});

describe("cacheKey", () => {
  it("includes mode so walk/car/bike do not collide", () => {
    expect(cacheKey(origin, destination, "WALKING")).not.toBe(
      cacheKey(origin, destination, "DRIVING"),
    );
  });
});

describe("fetchRoute", () => {
  it("requests the proxy and caches the result", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ route: sampleRoute }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const first = await fetchRoute(origin, destination, "WALKING");
    const second = await fetchRoute(origin, destination, "WALKING");

    expect(first).toEqual(sampleRoute);
    expect(second).toEqual(sampleRoute);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("/api/route?");
    expect(String(fetchMock.mock.calls[0][0])).toContain("mode=WALKING");
  });

  it("throws on proxy errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 502,
        json: async () => ({ error: "Routing error" }),
      }),
    );

    await expect(fetchRoute(origin, destination, "DRIVING")).rejects.toThrow(
      "Routing error",
    );
  });
});

describe("fetchRoutesForModes", () => {
  it("returns per-mode results and isolates failures", async () => {
    const fetchMock = vi.fn(async (input: string) => {
      if (String(input).includes("mode=WALKING")) {
        return {
          ok: true,
          json: async () => ({ route: sampleRoute }),
        };
      }
      return {
        ok: false,
        status: 502,
        json: async () => ({ error: "nope" }),
      };
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchRoutesForModes(origin, destination, [
      "WALKING",
      "DRIVING",
    ]);

    expect(result.WALKING).toEqual(sampleRoute);
    expect(result.DRIVING).toBeNull();
  });
});
