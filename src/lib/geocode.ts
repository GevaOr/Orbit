import type { LatLng, SearchResult } from "./types";

/** Reverse-geocode a map click via our Nominatim proxy. */
export async function reverseGeocode(
  location: LatLng,
  preferredName?: string,
): Promise<SearchResult> {
  const params = new URLSearchParams({
    lat: String(location.lat),
    lng: String(location.lng),
  });
  if (preferredName) params.set("name", preferredName);

  const res = await fetch(`/api/reverse?${params.toString()}`);
  const data = (await res.json().catch(() => null)) as {
    result?: SearchResult;
    error?: string;
  } | null;

  if (!res.ok || !data?.result) {
    throw new Error(data?.error || `Reverse geocode failed (${res.status})`);
  }

  return data.result;
}

/**
 * Pull a human-readable name from MapLibre rendered features under a click.
 * OpenFreeMap / OSM styles often expose `name` on POI & label layers.
 */
export function nameFromMapFeatures(
  features: Array<{ properties?: Record<string, unknown> | null }>,
): string | undefined {
  for (const feature of features) {
    const props = feature.properties;
    if (!props) continue;

    const name =
      (typeof props.name === "string" && props.name) ||
      (typeof props["name:en"] === "string" && props["name:en"]) ||
      (typeof props["name:he"] === "string" && props["name:he"]) ||
      (typeof props["name_en"] === "string" && props["name_en"]) ||
      undefined;

    if (!name?.trim()) continue;

    // Prefer POI-like classes over pure road geometry when both exist
    const cls = String(props.class || props.subclass || props.layer || "");
    if (
      cls.includes("road") ||
      cls.includes("street") ||
      cls === "highway"
    ) {
      // keep as fallback but continue looking for better POI names
      continue;
    }

    return name.trim();
  }

  // Fallback: first named feature including roads
  for (const feature of features) {
    const props = feature.properties;
    if (!props) continue;
    const name =
      (typeof props.name === "string" && props.name) ||
      (typeof props["name:en"] === "string" && props["name:en"]) ||
      (typeof props["name:he"] === "string" && props["name:he"]) ||
      undefined;
    if (name?.trim()) return name.trim();
  }

  return undefined;
}
