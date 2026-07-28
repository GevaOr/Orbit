import type {
  Destination,
  LatLng,
  OrbitPersistedState,
  Place,
  TravelMode,
} from "./types";

export const STORAGE_KEY = "orbit-state-v2";

const VALID_MODES: TravelMode[] = ["WALKING", "DRIVING", "CYCLING"];
const DEFAULT_MODES: TravelMode[] = ["WALKING", "DRIVING", "CYCLING"];

export function sanitizeModes(modes: unknown): TravelMode[] {
  if (!Array.isArray(modes)) return [...DEFAULT_MODES];
  const filtered = modes.filter((m): m is TravelMode =>
    VALID_MODES.includes(m as TravelMode),
  );
  return filtered.length ? filtered : [...DEFAULT_MODES];
}

function isLatLng(value: unknown): value is LatLng {
  if (!value || typeof value !== "object") return false;
  const v = value as LatLng;
  return Number.isFinite(v.lat) && Number.isFinite(v.lng);
}

function sanitizePlace(value: unknown): Place | null {
  if (!value || typeof value !== "object") return null;
  const p = value as Place;
  if (typeof p.id !== "string" || typeof p.name !== "string") return null;
  if (typeof p.address !== "string" || !isLatLng(p.location)) return null;
  return {
    id: p.id,
    name: p.name,
    address: p.address,
    location: { lat: p.location.lat, lng: p.location.lng },
    placeId: typeof p.placeId === "string" ? p.placeId : undefined,
  };
}

function sanitizeDestinations(value: unknown): Destination[] {
  if (!Array.isArray(value)) return [];
  const out: Destination[] = [];
  for (const item of value) {
    const place = sanitizePlace(item);
    if (!place) continue;
    const d = item as Destination;
    out.push({
      ...place,
      visible: d.visible !== false,
      color: typeof d.color === "string" ? d.color : "#3b82f6",
      routes: {},
      loading: false,
      error: undefined,
    });
  }
  return out;
}

/** Parse + validate persisted JSON into a safe app state shape. */
export function parsePersistedState(raw: string): OrbitPersistedState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<OrbitPersistedState>;
    const source = parsed.source ? sanitizePlace(parsed.source) : null;
    const destinations = sanitizeDestinations(parsed.destinations);
    const enabledModes = sanitizeModes(parsed.enabledModes);
    const activeDestinationId =
      typeof parsed.activeDestinationId === "string" &&
      destinations.some((d) => d.id === parsed.activeDestinationId)
        ? parsed.activeDestinationId
        : (destinations[0]?.id ?? null);

    return {
      source,
      destinations,
      enabledModes,
      activeDestinationId,
    };
  } catch {
    return null;
  }
}

export function loadPersistedState(): OrbitPersistedState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return parsePersistedState(raw);
  } catch {
    return null;
  }
}

export function savePersistedState(state: OrbitPersistedState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Quota or private mode — ignore
  }
}
