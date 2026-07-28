import { describe, expect, it } from "vitest";
import { pointsFingerprint, sameLocation } from "@/lib/geo";

describe("sameLocation", () => {
  it("compares rounded coordinates", () => {
    expect(
      sameLocation({ lat: 32.08531, lng: 34.78182 }, { lat: 32.085309, lng: 34.781821 }),
    ).toBe(true);
    expect(
      sameLocation({ lat: 32.08, lng: 34.78 }, { lat: 32.09, lng: 34.78 }),
    ).toBe(false);
  });
});

describe("pointsFingerprint", () => {
  it("ignores hidden destinations and is stable for the same places", () => {
    const source = { lat: 32.1, lng: 34.8 };
    const destinations = [
      {
        id: "a",
        visible: true,
        location: { lat: 32.2, lng: 34.9 },
      },
      {
        id: "b",
        visible: false,
        location: { lat: 32.3, lng: 35.0 },
      },
    ];

    const a = pointsFingerprint(source, destinations);
    const b = pointsFingerprint(source, destinations);
    expect(a).toBe(b);
    expect(a).toContain("d:a:");
    expect(a).not.toContain("d:b:");
  });

  it("changes when a visible destination moves", () => {
    const source = { lat: 32.1, lng: 34.8 };
    const before = pointsFingerprint(source, [
      { id: "a", visible: true, location: { lat: 32.2, lng: 34.9 } },
    ]);
    const after = pointsFingerprint(source, [
      { id: "a", visible: true, location: { lat: 32.25, lng: 34.9 } },
    ]);
    expect(before).not.toBe(after);
  });
});
