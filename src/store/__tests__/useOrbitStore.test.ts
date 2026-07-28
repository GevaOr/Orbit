import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchRoutesForModes = vi.fn();

vi.mock("@/lib/directions", () => ({
  fetchRoutesForModes: (...args: unknown[]) => fetchRoutesForModes(...args),
}));

vi.mock("@/lib/storage", () => ({
  loadPersistedState: vi.fn(() => null),
  savePersistedState: vi.fn(),
}));

import { savePersistedState } from "@/lib/storage";
import { useOrbitStore } from "@/store/useOrbitStore";

const home = {
  name: "Home",
  address: "Street 1, City",
  location: { lat: 32.1, lng: 34.8 },
};

const work = {
  name: "Work",
  address: "Office Rd, City",
  location: { lat: 32.2, lng: 34.9 },
};

function resetStore() {
  useOrbitStore.setState({
    source: null,
    destinations: [],
    enabledModes: ["WALKING", "DRIVING", "CYCLING"],
    activeDestinationId: null,
    activeMode: "WALKING",
    hydrated: false,
    sidebarOpen: true,
  });
}

beforeEach(() => {
  resetStore();
  fetchRoutesForModes.mockReset();
  fetchRoutesForModes.mockResolvedValue({
    WALKING: {
      distanceMeters: 1000,
      distanceText: "1.0 km",
      durationSeconds: 900,
      durationText: "15 min",
      path: [],
    },
    DRIVING: {
      distanceMeters: 1200,
      distanceText: "1.2 km",
      durationSeconds: 180,
      durationText: "3 min",
      path: [],
    },
    CYCLING: {
      distanceMeters: 1100,
      distanceText: "1.1 km",
      durationSeconds: 300,
      durationText: "5 min",
      path: [],
    },
  });
  vi.mocked(savePersistedState).mockClear();
});

describe("useOrbitStore", () => {
  it("sets a single source and refreshes routes for existing destinations", async () => {
    // Mock fetchRoutesForModes to resolve immediately
    fetchRoutesForModes.mockResolvedValue({});
    
    // First set a source, then add destination
    useOrbitStore.getState().setSource(home);
    
    useOrbitStore.getState().addDestination(work);
    await vi.waitFor(() => {
      expect(fetchRoutesForModes).toHaveBeenCalled();
    });
    fetchRoutesForModes.mockClear();

    // Change source and verify routes are refreshed
    useOrbitStore.getState().setSource(home);
    expect(useOrbitStore.getState().source?.name).toBe("Home");

    await vi.waitFor(() => {
      expect(fetchRoutesForModes).toHaveBeenCalled();
    });
    expect(fetchRoutesForModes.mock.calls[0][0]).toEqual(home.location);
  });

  it("adds destinations with distinct colors and activates the newest", async () => {
    useOrbitStore.getState().setSource(home);
    useOrbitStore.getState().addDestination(work);
    useOrbitStore.getState().addDestination({
      name: "School",
      address: "School St",
      location: { lat: 32.15, lng: 34.85 },
    });

    const { destinations, activeDestinationId } = useOrbitStore.getState();
    expect(destinations).toHaveLength(2);
    expect(destinations[0].color).not.toBe(destinations[1].color);
    expect(activeDestinationId).toBe(destinations[1].id);
  });

  it("never disables the last travel mode", () => {
    useOrbitStore.setState({ enabledModes: ["WALKING"], activeMode: "WALKING" });
    useOrbitStore.getState().toggleMode("WALKING");
    expect(useOrbitStore.getState().enabledModes).toEqual(["WALKING"]);
  });

  it("moves activeMode when the current mode is disabled", () => {
    useOrbitStore.setState({
      enabledModes: ["WALKING", "DRIVING"],
      activeMode: "WALKING",
    });
    useOrbitStore.getState().toggleMode("WALKING");
    expect(useOrbitStore.getState().enabledModes).toEqual(["DRIVING"]);
    expect(useOrbitStore.getState().activeMode).toBe("DRIVING");
  });

  it("toggles destination visibility", () => {
    useOrbitStore.getState().addDestination(work);
    const id = useOrbitStore.getState().destinations[0].id;
    useOrbitStore.getState().toggleDestinationVisible(id);
    expect(useOrbitStore.getState().destinations[0].visible).toBe(false);
  });

  it("removes a destination and reassigns active id", () => {
    useOrbitStore.getState().addDestination(work);
    useOrbitStore.getState().addDestination({
      name: "Gym",
      address: "Gym",
      location: { lat: 32.12, lng: 34.82 },
    });
    const [first, second] = useOrbitStore.getState().destinations;
    useOrbitStore.getState().setActiveDestination(first.id);
    useOrbitStore.getState().removeDestination(first.id);
    expect(useOrbitStore.getState().destinations.map((d) => d.id)).toEqual([
      second.id,
    ]);
    expect(useOrbitStore.getState().activeDestinationId).toBe(second.id);
  });

  it("drops stale route results if the source changes mid-flight", async () => {
    const resolvers: Array<(value: unknown) => void> = [];
    fetchRoutesForModes.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvers.push(resolve);
        }),
    );

    useOrbitStore.getState().setSource(home);
    useOrbitStore.getState().addDestination(work);
    // First dest refresh is pending
    expect(resolvers.length).toBeGreaterThanOrEqual(1);

    useOrbitStore.getState().setSource({
      name: "Other",
      address: "Other",
      location: { lat: 31.0, lng: 35.0 },
    });

    // Resolve the original (stale) in-flight request
    resolvers[0]?.({
      WALKING: {
        distanceMeters: 1,
        distanceText: "1 m",
        durationSeconds: 1,
        durationText: "<1 min",
        path: [],
      },
    });

    await Promise.resolve();
    await Promise.resolve();

    const dest = useOrbitStore.getState().destinations[0];
    // Stale 1m walk from the old source must not stick
    expect(dest.routes.WALKING?.distanceMeters).not.toBe(1);
  });

  it("clears all places", () => {
    useOrbitStore.getState().setSource(home);
    useOrbitStore.getState().addDestination(work);
    useOrbitStore.getState().clearAll();
    expect(useOrbitStore.getState().source).toBeNull();
    expect(useOrbitStore.getState().destinations).toEqual([]);
    expect(useOrbitStore.getState().activeDestinationId).toBeNull();
  });
});
