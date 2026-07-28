import { describe, expect, it } from "vitest";
import {
  bboxSpanOk,
  buildOverpassQuery,
  getPoiCategory,
  isPoiCategoryId,
  mapOverpassElements,
} from "@/lib/overpass";
import { POI_CATEGORIES } from "@/lib/types";

describe("POI categories (project coverage)", () => {
  it("includes Orbit plan categories", () => {
    const ids = POI_CATEGORIES.map((c) => c.id);
    for (const required of [
      "school",
      "office",
      "supermarket",
      "fuel",
      "worship",
      "attraction",
      "restaurant",
      "hotel",
      "transit",
      "bank",
      "library",
      "cinema",
    ] as const) {
      expect(ids).toContain(required);
    }
    expect(POI_CATEGORIES.length).toBeGreaterThanOrEqual(16);
  });

  it("only allowlists known category ids", () => {
    expect(isPoiCategoryId("school")).toBe(true);
    expect(isPoiCategoryId("casino")).toBe(false);
    expect(isPoiCategoryId(null)).toBe(false);
  });
});

describe("buildOverpassQuery", () => {
  it("embeds allowlisted tags and bbox only", () => {
    const school = getPoiCategory("school")!;
    const q = buildOverpassQuery(school, {
      south: 31.7,
      west: 35.1,
      north: 31.8,
      east: 35.2,
    });
    expect(q).toContain('amenity"="school"');
    expect(q).toContain("31.7,35.1,31.8,35.2");
    expect(q).not.toContain("evil");
  });
});

describe("bboxSpanOk", () => {
  it("rejects huge bounding boxes", () => {
    expect(
      bboxSpanOk({ south: 0, west: 0, north: 1, east: 1 }),
    ).toBe(false);
    expect(
      bboxSpanOk({ south: 32.0, west: 34.7, north: 32.1, east: 34.85 }),
    ).toBe(true);
  });
});

describe("mapOverpassElements", () => {
  it("maps named nodes and skips unnamed ones", () => {
    const pois = mapOverpassElements(
      {
        elements: [
          {
            type: "node",
            id: 1,
            lat: 32.1,
            lon: 34.8,
            tags: { name: "Central School", amenity: "school" },
          },
          {
            type: "node",
            id: 2,
            lat: 32.11,
            lon: 34.81,
            tags: { amenity: "school" },
          },
        ],
      },
      "school",
    );
    expect(pois).toHaveLength(1);
    expect(pois[0].name).toBe("Central School");
    expect(pois[0].category).toBe("school");
    expect(pois[0].placeId).toBe("osm-node-1");
  });

  it("handles new POI categories", () => {
    const bankPoi = mapOverpassElements(
      {
        elements: [
          {
            type: "node",
            id: 1,
            lat: 32.1,
            lon: 34.8,
            tags: { name: "Main Bank", amenity: "bank" },
          },
        ],
      },
      "bank",
    );
    expect(bankPoi).toHaveLength(1);
    expect(bankPoi[0].category).toBe("bank");

    const cinemaPoi = mapOverpassElements(
      {
        elements: [
          {
            type: "node",
            id: 2,
            lat: 32.11,
            lon: 34.81,
            tags: { name: "City Cinema", amenity: "cinema" },
          },
        ],
      },
      "cinema",
    );
    expect(cinemaPoi).toHaveLength(1);
    expect(cinemaPoi[0].category).toBe("cinema");
  });
});
