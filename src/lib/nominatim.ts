import type { LatLng, SearchResult } from "./types";

export type NominatimAddress = Record<string, string | undefined>;

export type NominatimPlace = {
  place_id?: number | string;
  lat?: string | number;
  lon?: string | number;
  display_name?: string;
  name?: string;
  type?: string;
  class?: string;
  address?: NominatimAddress;
};

/** Strip bilingual "A | B" labels Nominatim sometimes returns. */
function cleanLabel(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const primary = value.split("|")[0]?.trim();
  return primary || undefined;
}

function firstOf(
  address: NominatimAddress | undefined,
  keys: string[],
): string | undefined {
  if (!address) return undefined;
  for (const key of keys) {
    const v = cleanLabel(address[key]);
    if (v) return v;
  }
  return undefined;
}

/** Street line with a clear house number, e.g. "מעשה חושב 1". */
export function formatStreetLine(address?: NominatimAddress): string | undefined {
  if (!address) return undefined;

  const road = firstOf(address, [
    "road",
    "pedestrian",
    "footway",
    "path",
    "residential",
    "street",
  ]);
  const house = cleanLabel(address.house_number);

  if (road && house) return `${road} ${house}`;
  if (road) return road;
  if (house) return `No. ${house}`;
  return undefined;
}

/** Locality bits only — no postcode / district / country noise. */
export function formatLocality(address?: NominatimAddress): string | undefined {
  if (!address) return undefined;

  const neighbourhood = firstOf(address, [
    "neighbourhood",
    "neighborhood",
    "suburb",
    "quarter",
    "city_district",
    "residential",
  ]);
  const city = firstOf(address, [
    "city",
    "town",
    "village",
    "municipality",
    "city_district",
  ]);

  const parts: string[] = [];
  if (neighbourhood && neighbourhood !== city) parts.push(neighbourhood);
  if (city) parts.push(city);

  // If we only have a county-level place, use it sparingly
  if (parts.length === 0) {
    const fallback = firstOf(address, ["county", "state_district", "state"]);
    if (fallback) parts.push(fallback);
  }

  return parts.length ? parts.join(", ") : undefined;
}

function poiName(
  item: NominatimPlace,
  address?: NominatimAddress,
): string | undefined {
  const fromItem = cleanLabel(item.name);
  if (fromItem) return fromItem;

  return firstOf(address, [
    "amenity",
    "shop",
    "tourism",
    "leisure",
    "office",
    "building",
    "historic",
    "public_building",
    "railway",
    "aeroway",
  ]);
}

/**
 * Build a concise name + address from Nominatim structured fields.
 * Example:
 *   name:    "מעשה חושב 1"
 *   address: "גבעות ארנונה, ירושלים"
 */
export function formatNominatimPlace(
  item: NominatimPlace,
  opts?: {
    preferredName?: string;
    location?: LatLng;
  },
): SearchResult {
  const address = item.address;
  const street = formatStreetLine(address);
  const locality = formatLocality(address);
  const poi = poiName(item, address);
  const preferred = opts?.preferredName?.trim();

  let name: string;
  let line: string | undefined;

  if (preferred) {
    name = preferred;
    // Prefer street+number under a POI/map label name
    line = [street, locality].filter(Boolean).join(", ") || locality;
  } else if (poi && street && poi !== street && !street.startsWith(poi)) {
    // Named place on a street
    name = poi;
    line = [street, locality].filter(Boolean).join(", ");
  } else if (street) {
    // Address point — put number in the title so it's obvious
    name = street;
    line = locality;
  } else if (poi) {
    name = poi;
    line = locality;
  } else if (locality) {
    name = locality.split(",")[0]!.trim();
    line = locality;
  } else {
    // Last resort: trim noisy display_name
    const raw = cleanLabel(item.display_name) || "Dropped pin";
    const parts = raw
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean)
      // Drop postcodes, pure numbers, country-ish trailing junk
      .filter((p) => !/^\d{4,}$/.test(p))
      .filter((p) => !/ישראל|Israel|Palestine|ال/i.test(p));
    name = parts[0] || raw;
    line = parts.slice(1, 3).join(", ") || undefined;
  }

  // Avoid "Name / Name, city" duplication
  if (line && (line === name || line.startsWith(`${name},`))) {
    const rest = line
      .slice(name.length)
      .replace(/^,\s*/, "")
      .trim();
    line = rest || undefined;
  }

  const lat =
    opts?.location?.lat ??
    (item.lat != null ? Number(item.lat) : 0);
  const lng =
    opts?.location?.lng ??
    (item.lon != null ? Number(item.lon) : 0);

  return {
    placeId: String(item.place_id ?? `pin_${lat}_${lng}`),
    name,
    address: line || name,
    location: { lat, lng },
  };
}
