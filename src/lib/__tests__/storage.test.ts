import { describe, expect, it } from "vitest";
import { parsePersistedState, sanitizeModes } from "@/lib/storage";

describe("sanitizeModes", () => {
  it("keeps valid travel modes", () => {
    expect(sanitizeModes(["WALKING", "CYCLING"])).toEqual([
      "WALKING",
      "CYCLING",
    ]);
  });

  it("drops unknown modes and falls back when empty", () => {
    expect(sanitizeModes(["TRANSIT", "hoverboard"])).toEqual([
      "WALKING",
      "DRIVING",
      "CYCLING",
    ]);
  });
});

describe("parsePersistedState", () => {
  it("returns null for invalid JSON", () => {
    expect(parsePersistedState("{not json")).toBeNull();
  });

  it("sanitizes a valid payload and clears routes", () => {
    const raw = JSON.stringify({
      source: {
        id: "s1",
        name: "Home",
        address: "Street 1, City",
        location: { lat: 32.1, lng: 34.8 },
      },
      destinations: [
        {
          id: "d1",
          name: "Work",
          address: "Office",
          location: { lat: 32.2, lng: 34.9 },
          visible: true,
          color: "#ef4444",
          routes: { WALKING: { durationText: "stale" } },
          loading: true,
        },
        { id: "bad" },
      ],
      enabledModes: ["WALKING", "TRANSIT"],
      activeDestinationId: "missing",
    });

    const state = parsePersistedState(raw);
    expect(state).not.toBeNull();
    expect(state!.source?.name).toBe("Home");
    expect(state!.destinations).toHaveLength(1);
    expect(state!.destinations[0].routes).toEqual({});
    expect(state!.destinations[0].loading).toBe(false);
    expect(state!.enabledModes).toEqual(["WALKING"]);
    expect(state!.activeDestinationId).toBe("d1");
  });

  it("rejects destinations with non-numeric coordinates", () => {
    const raw = JSON.stringify({
      source: null,
      destinations: [
        {
          id: "d1",
          name: "X",
          address: "Y",
          location: { lat: "nope", lng: 1 },
          visible: true,
          color: "#000",
          routes: {},
        },
      ],
      enabledModes: ["WALKING"],
      activeDestinationId: null,
    });
    const state = parsePersistedState(raw);
    expect(state!.destinations).toEqual([]);
  });
});
