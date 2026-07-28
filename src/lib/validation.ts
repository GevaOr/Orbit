import type { BBox, LatLng } from "./types";
import { bboxSpanOk } from "./overpass";

export const MAX_SEARCH_QUERY_LENGTH = 200;
export const MAX_PREFERRED_NAME_LENGTH = 120;

export function isValidLatLng(value: LatLng): boolean {
  return (
    Number.isFinite(value.lat) &&
    Number.isFinite(value.lng) &&
    value.lat >= -90 &&
    value.lat <= 90 &&
    value.lng >= -180 &&
    value.lng <= 180
  );
}

export function parseBBox(params: {
  south: number | null;
  west: number | null;
  north: number | null;
  east: number | null;
}): BBox | null {
  const { south, west, north, east } = params;
  if (
    south == null ||
    west == null ||
    north == null ||
    east == null ||
    !isValidLatLng({ lat: south, lng: west }) ||
    !isValidLatLng({ lat: north, lng: east }) ||
    south >= north ||
    west >= east
  ) {
    return null;
  }
  const bbox = { south, west, north, east };
  if (!bboxSpanOk(bbox)) return null;
  return bbox;
}

/**
 * Normalize a free-text search query for Nominatim.
 * Rejects empty/too-long input; strips control characters.
 */
export function sanitizeSearchQuery(raw: string | null | undefined): string | null {
  if (raw == null) return null;
  // eslint-disable-next-line no-control-regex
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (cleaned.length < 2) return null;
  if (cleaned.length > MAX_SEARCH_QUERY_LENGTH) {
    return cleaned.slice(0, MAX_SEARCH_QUERY_LENGTH);
  }
  return cleaned;
}

export function sanitizePreferredName(
  raw: string | null | undefined,
): string | undefined {
  if (raw == null) return undefined;
  // eslint-disable-next-line no-control-regex
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (!cleaned) return undefined;
  return cleaned.slice(0, MAX_PREFERRED_NAME_LENGTH);
}
