import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as getRoute } from "@/app/api/route/route";
import { GET as getSearch } from "@/app/api/search/route";
import { GET as getReverse } from "@/app/api/reverse/route";
import { GET as getPois } from "@/app/api/pois/route";

afterEach(() => {
  vi.unstubAllGlobals();
});

function req(url: string) {
  return new NextRequest(url);
}

describe("GET /api/route", () => {
  it("rejects missing params", async () => {
    const res = await getRoute(req("http://localhost/api/route"));
    expect(res.status).toBe(400);
  });

  it("rejects coordinates out of range", async () => {
    const res = await getRoute(
      req(
        "http://localhost/api/route?fromLat=999&fromLng=1&toLat=2&toLng=3&mode=WALKING",
      ),
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/range/i);
  });

  it("proxies to allowlisted OSRM host and returns mapped metrics", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        code: "Ok",
        routes: [
          {
            distance: 900,
            duration: 180,
            geometry: { coordinates: [[34.8, 32.1], [34.9, 32.2]] },
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await getRoute(
      req(
        "http://localhost/api/route?fromLat=32.1&fromLng=34.8&toLat=32.2&toLng=34.9&mode=DRIVING",
      ),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.route.durationText).toBe("3 min");
    expect(body.mode).toBe("DRIVING");

    const calledUrl = String(fetchMock.mock.calls[0][0]);
    expect(calledUrl).toContain("routing.openstreetmap.de/routed-car");
    expect(calledUrl).not.toContain("evil.example");
  });
});

describe("GET /api/search", () => {
  it("returns empty results for short queries without calling Nominatim", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await getSearch(req("http://localhost/api/search?q=a"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ results: [] });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("formats Nominatim hits", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [
          {
            place_id: 9,
            lat: "32.08",
            lon: "34.78",
            display_name: "Cafe, Tel Aviv, Israel",
            name: "Cafe",
            address: { city: "Tel Aviv", country: "Israel" },
          },
        ],
      }),
    );

    const res = await getSearch(req("http://localhost/api/search?q=cafe"));
    const body = await res.json();
    expect(body.results[0].name).toBe("Cafe");
    expect(body.results[0].address).toBe("Tel Aviv");
  });
});

describe("GET /api/reverse", () => {
  it("rejects invalid coordinates", async () => {
    const res = await getReverse(
      req("http://localhost/api/reverse?lat=1000&lng=1"),
    );
    expect(res.status).toBe(400);
  });

  it("returns a concise place for a map pin", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          place_id: 11,
          lat: "31.75",
          lon: "35.22",
          display_name: "long verbose string",
          address: {
            road: "מעשה חושב",
            house_number: "1",
            suburb: "גבעות ארנונה",
            city: "ירושלים",
            country: "ישראל",
          },
        }),
      }),
    );

    const res = await getReverse(
      req("http://localhost/api/reverse?lat=31.75&lng=35.22"),
    );
    const body = await res.json();
    expect(body.result.name).toBe("מעשה חושב 1");
    expect(body.result.address).toBe("גבעות ארנונה, ירושלים");
    expect(body.result.location).toEqual({ lat: 31.75, lng: 35.22 });
  });

  it("applies security headers to all responses", async () => {
    const fetchMock = vi.fn((input: RequestInfo) => {
      const url = String(input);
      if (url.includes("routing.openstreetmap.de")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            code: "Ok",
            routes: [
              {
                distance: 900,
                duration: 180,
                geometry: { coordinates: [[34.8, 32.1], [34.9, 32.2]] },
              },
            ],
          }),
        });
      }
      if (url.includes("nominatim")) {
        return Promise.resolve({
          ok: true,
          json: async () =>
            url.includes("reverse")
              ? {
                  place_id: 1,
                  lat: "32.1",
                  lon: "34.8",
                  display_name: "Test",
                  address: { city: "Test City" },
                }
              : [],
        });
      }
      return Promise.resolve({ ok: true, json: async () => [] });
    });
    vi.stubGlobal("fetch", fetchMock);

    const routeRes = await getRoute(
      req(
        "http://localhost/api/route?fromLat=32.1&fromLng=34.8&toLat=32.2&toLng=34.9&mode=DRIVING",
      ),
    );
    expect(routeRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(routeRes.headers.get("X-Frame-Options")).toBe("DENY");
    expect(routeRes.headers.get("X-Powered-By")).toBeNull();

    const searchRes = await getSearch(
      req("http://localhost/api/search?q=test"),
    );
    expect(searchRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(searchRes.headers.get("X-Frame-Options")).toBe("DENY");

    const reverseRes = await getReverse(
      req("http://localhost/api/reverse?lat=32.1&lng=34.8"),
    );
    expect(reverseRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(reverseRes.headers.get("X-Frame-Options")).toBe("DENY");
  });
});
