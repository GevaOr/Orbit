import { describe, expect, it } from "vitest";
import {
  formatDistance,
  formatDuration,
  shortName,
} from "@/lib/format";

describe("formatDistance", () => {
  it("formats meters under 1 km", () => {
    expect(formatDistance(539)).toBe("539 m");
  });

  it("formats short kilometers with one decimal", () => {
    expect(formatDistance(1200)).toBe("1.2 km");
  });

  it("formats longer distances as whole kilometers", () => {
    expect(formatDistance(15_400)).toBe("15 km");
  });

  it("handles invalid values", () => {
    expect(formatDistance(Number.NaN)).toBe("—");
    expect(formatDistance(-3)).toBe("—");
  });
});

describe("formatDuration", () => {
  it("shows sub-minute trips clearly", () => {
    expect(formatDuration(12)).toBe("<1 min");
  });

  it("formats minutes", () => {
    expect(formatDuration(180)).toBe("3 min");
  });

  it("formats hours and minutes", () => {
    expect(formatDuration(3720)).toBe("1 hr 2 min");
  });

  it("formats whole hours", () => {
    expect(formatDuration(7200)).toBe("2 hr");
  });
});

describe("shortName", () => {
  it("prefers an explicit name", () => {
    expect(shortName("Cafe X", "Cafe X, Tel Aviv")).toBe("Cafe X");
  });

  it("falls back to the first address segment", () => {
    expect(shortName("", "Main St 1, City")).toBe("Main St 1");
  });
});
