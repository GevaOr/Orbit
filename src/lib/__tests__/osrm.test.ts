import { describe, expect, it } from "vitest";
import { buildOsrmUrl, isTravelMode, mapOsrmResponse } from "@/lib/osrm";

describe("isTravelMode", () => {
  it("accepts supported modes only", () => {
    expect(isTravelMode("WALKING")).toBe(true);
    expect(isTravelMode("TRANSIT")).toBe(false);
    expect(isTravelMode(null)).toBe(false);
  });
});

describe("buildOsrmUrl", () => {
  it("uses lon,lat order and profile-specific hosts", () => {
    const from = { lat: 32.1, lng: 34.8 };
    const to = { lat: 32.2, lng: 34.9 };

    const walk = buildOsrmUrl("WALKING", from, to);
    const drive = buildOsrmUrl("DRIVING", from, to);
    const bike = buildOsrmUrl("CYCLING", from, to);

    expect(walk).toContain("routed-foot");
    expect(drive).toContain("routed-car");
    expect(bike).toContain("routed-bike");
    expect(walk).toContain("34.8,32.1;34.9,32.2");
    expect(walk.startsWith("https://routing.openstreetmap.de/")).toBe(true);
  });
});

describe("mapOsrmResponse", () => {
  it("maps a successful route", () => {
    const route = mapOsrmResponse({
      code: "Ok",
      routes: [
        {
          distance: 1200.4,
          duration: 600.2,
          geometry: {
            coordinates: [
              [34.8, 32.1],
              [34.81, 32.11],
            ],
          },
        },
      ],
    });

    expect(route).not.toBeNull();
    expect(route!.distanceMeters).toBe(1200);
    expect(route!.durationSeconds).toBe(600);
    expect(route!.distanceText).toBe("1.2 km");
    expect(route!.durationText).toBe("10 min");
    expect(route!.path).toEqual([
      { lat: 32.1, lng: 34.8 },
      { lat: 32.11, lng: 34.81 },
    ]);
  });

  it("returns null when OSRM finds nothing", () => {
    expect(mapOsrmResponse({ code: "NoRoute" })).toBeNull();
  });
});
