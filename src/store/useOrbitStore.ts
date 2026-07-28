"use client";

import { create } from "zustand";
import { fetchRoutesForModes } from "@/lib/directions";
import { createId, shortName } from "@/lib/format";
import { sameLocation } from "@/lib/geo";
import { loadPersistedState, savePersistedState } from "@/lib/storage";
import {
  DESTINATION_COLORS,
  type Destination,
  type Place,
  type TravelMode,
} from "@/lib/types";

type OrbitState = {
  source: Place | null;
  destinations: Destination[];
  enabledModes: TravelMode[];
  activeDestinationId: string | null;
  activeMode: TravelMode;
  hydrated: boolean;
  sidebarOpen: boolean;

  hydrate: () => void;
  setSidebarOpen: (open: boolean) => void;
  setSource: (place: Omit<Place, "id"> | null) => void;
  addDestination: (place: Omit<Place, "id">) => void;
  removeDestination: (id: string) => void;
  toggleDestinationVisible: (id: string) => void;
  setActiveDestination: (id: string | null) => void;
  toggleMode: (mode: TravelMode) => void;
  setActiveMode: (mode: TravelMode) => void;
  refreshRoutes: (destinationId?: string, signal?: AbortSignal) => Promise<void>;
  clearAll: () => void;
};

function nextColor(existing: Destination[]): string {
  const used = new Set(existing.map((d) => d.color));
  return (
    DESTINATION_COLORS.find((c) => !used.has(c)) ??
    DESTINATION_COLORS[existing.length % DESTINATION_COLORS.length]
  );
}

function persist(get: () => OrbitState) {
  const { source, destinations, enabledModes, activeDestinationId } = get();
  savePersistedState({
    source,
    destinations,
    enabledModes,
    activeDestinationId,
  });
}

export const useOrbitStore = create<OrbitState>((set, get) => ({
  source: null,
  destinations: [],
  enabledModes: ["WALKING", "DRIVING", "CYCLING"],
  activeDestinationId: null,
  activeMode: "WALKING",
  hydrated: false,
  sidebarOpen: true,

  hydrate: () => {
    if (get().hydrated) return;
    const saved = loadPersistedState();
    if (saved) {
      set({
        source: saved.source,
        destinations: saved.destinations.map((d) => ({
          ...d,
          // Drop persisted route metrics — recompute with current routing backend
          routes: {},
          loading: Boolean(saved.source),
          error: undefined,
        })),
        enabledModes: saved.enabledModes?.length
          ? saved.enabledModes
          : ["WALKING", "DRIVING", "CYCLING"],
        activeDestinationId: saved.activeDestinationId,
        hydrated: true,
      });
    } else {
      set({ hydrated: true });
    }
  },

  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  setSource: (place) => {
    if (!place) {
      set({ source: null });
      persist(get);
      return;
    }
    const source: Place = {
      id: createId(),
      name: shortName(place.name, place.address),
      address: place.address,
      location: place.location,
      placeId: place.placeId,
    };
    set({ source });
    persist(get);
    get()
      .refreshRoutes()
      .catch(() => undefined);
  },

  addDestination: (place) => {
    const { destinations } = get();
    const dest: Destination = {
      id: createId(),
      name: shortName(place.name, place.address),
      address: place.address,
      location: place.location,
      placeId: place.placeId,
      visible: true,
      color: nextColor(destinations),
      routes: {},
      loading: false,
    };
    set({
      destinations: [...destinations, dest],
      activeDestinationId: dest.id,
    });
    persist(get);
    get()
      .refreshRoutes(dest.id)
      .catch(() => undefined);
  },

  removeDestination: (id) => {
    const { destinations, activeDestinationId } = get();
    const next = destinations.filter((d) => d.id !== id);
    set({
      destinations: next,
      activeDestinationId:
        activeDestinationId === id
          ? (next[0]?.id ?? null)
          : activeDestinationId,
    });
    persist(get);
  },

  toggleDestinationVisible: (id) => {
    set({
      destinations: get().destinations.map((d) =>
        d.id === id ? { ...d, visible: !d.visible } : d,
      ),
    });
    persist(get);
  },

  setActiveDestination: (id) => set({ activeDestinationId: id }),

  toggleMode: (mode) => {
    const { enabledModes, activeMode } = get();
    const isOn = enabledModes.includes(mode);
    // Keep at least one mode enabled
    if (isOn && enabledModes.length === 1) return;

    const next = isOn
      ? enabledModes.filter((m) => m !== mode)
      : [...enabledModes, mode];

    set({
      enabledModes: next,
      activeMode: next.includes(activeMode) ? activeMode : next[0],
    });
    persist(get);
    get()
      .refreshRoutes()
      .catch(() => undefined);
  },

  setActiveMode: (mode) => {
    const { enabledModes } = get();
    if (!enabledModes.includes(mode)) return;
    set({ activeMode: mode });
  },

  refreshRoutes: async (destinationId, signal?: AbortSignal) => {
    const { source, destinations, enabledModes } = get();
    if (!source) return;

    const sourceLocation = source.location;
    const sourceId = source.id;
    const modes = [...enabledModes];

    const targets = destinationId
      ? destinations.filter((d) => d.id === destinationId)
      : destinations;

    if (!targets.length) return;

    const targetIds = new Set(targets.map((t) => t.id));

    // Mark loading
    set({
      destinations: get().destinations.map((d) =>
        targetIds.has(d.id)
          ? { ...d, loading: true, error: undefined }
          : d,
      ),
    });

    // Create a new AbortController if no signal provided
    const controller = signal ? null : new AbortController();
    const combinedSignal = signal || controller?.signal;

    try {
      await Promise.all(
        targets.map(async (dest) => {
          // Check if already cancelled
          if (combinedSignal?.aborted) return;

          try {
            const routes = await fetchRoutesForModes(
              sourceLocation,
              dest.location,
              modes,
              combinedSignal,
            );

            // Drop stale results if source changed or dest was removed
            const current = get();
            if (
              !current.source ||
              current.source.id !== sourceId ||
              !sameLocation(current.source.location, sourceLocation) ||
              !current.destinations.some((d) => d.id === dest.id)
            ) {
              return;
            }

            set({
              destinations: get().destinations.map((d) =>
                d.id === dest.id
                  ? {
                      ...d,
                      routes: { ...d.routes, ...routes },
                      loading: false,
                      error: undefined,
                    }
                  : d,
              ),
            });
          } catch (err) {
            const current = get();
            if (!current.destinations.some((d) => d.id === dest.id)) return;

            // Don't show error if request was cancelled
            if (err instanceof Error && err.name === "AbortError") {
              return;
            }

            set({
              destinations: get().destinations.map((d) =>
                d.id === dest.id
                  ? {
                      ...d,
                      loading: false,
                      error:
                        err instanceof Error
                          ? err.message
                          : "Failed to load routes",
                    }
                  : d,
              ),
            });
          }
        }),
      );
    } finally {
      // Clean up controller if we created it
      controller?.abort();
    }

    persist(get);
  },

  clearAll: () => {
    set({
      source: null,
      destinations: [],
      activeDestinationId: null,
    });
    persist(get);
  },
}));
