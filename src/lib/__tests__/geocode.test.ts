import { describe, expect, it } from "vitest";
import { nameFromMapFeatures } from "@/lib/geocode";

describe("nameFromMapFeatures", () => {
  it("prefers POI names over road labels", () => {
    const name = nameFromMapFeatures([
      { properties: { name: "Herzl", class: "road" } },
      { properties: { name: "Cafe X", class: "poi" } },
    ]);
    expect(name).toBe("Cafe X");
  });

  it("falls back to a road name when no POI exists", () => {
    const name = nameFromMapFeatures([
      { properties: { name: "Herzl", class: "street" } },
    ]);
    expect(name).toBe("Herzl");
  });

  it("supports localized name tags", () => {
    const name = nameFromMapFeatures([
      { properties: { "name:he": "כיכר דיזנגוף", class: "place" } },
    ]);
    expect(name).toBe("כיכר דיזנגוף");
  });

  it("returns undefined when nothing is named", () => {
    expect(nameFromMapFeatures([{ properties: { class: "landuse" } }])).toBeUndefined();
  });
});
