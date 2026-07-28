import {
  POI_CATEGORIES,
  type BBox,
  type MapPoi,
  type PoiCategory,
  type PoiCategoryId,
} from "./types";

export const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
export const MAX_POIS_PER_CATEGORY = 60;
/** Reject huge map views to keep Overpass fair-use friendly (~city district). */
export const MAX_BBOX_SPAN_DEG = 0.35;

type OverpassElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

export type OverpassResponse = {
  elements?: OverpassElement[];
  remark?: string;
};

export function getPoiCategory(id: string): PoiCategory | undefined {
  return POI_CATEGORIES.find((c) => c.id === id);
}

export function isPoiCategoryId(value: string | null): value is PoiCategoryId {
  return POI_CATEGORIES.some((c) => c.id === value);
}

export function bboxSpanOk(bbox: BBox): boolean {
  const latSpan = bbox.north - bbox.south;
  const lngSpan = bbox.east - bbox.west;
  return (
    latSpan > 0 &&
    lngSpan > 0 &&
    latSpan <= MAX_BBOX_SPAN_DEG &&
    lngSpan <= MAX_BBOX_SPAN_DEG
  );
}

/** Build a safe Overpass QL query from an allowlisted category + bbox. */
export function buildOverpassQuery(
  category: PoiCategory,
  bbox: BBox,
  limit = MAX_POIS_PER_CATEGORY,
): string {
  const { south, west, north, east } = bbox;
  const bboxStr = `${south},${west},${north},${east}`;
  const filters = category.tags
    .map(({ key, value }) => {
      // key/value come only from our allowlist — never from raw user input
      const selector =
        value === "*" ? `["${key}"]` : `["${key}"="${value}"]`;
      return `node${selector}(${bboxStr});way${selector}(${bboxStr});`;
    })
    .join("");

  return `
[out:json][timeout:20];
(
  ${filters}
);
out center ${Math.min(limit, MAX_POIS_PER_CATEGORY)};
`.trim();
}

function elementLocation(el: OverpassElement): { lat: number; lng: number } | null {
  if (typeof el.lat === "number" && typeof el.lon === "number") {
    return { lat: el.lat, lng: el.lon };
  }
  if (el.center && typeof el.center.lat === "number" && typeof el.center.lon === "number") {
    return { lat: el.center.lat, lng: el.center.lon };
  }
  return null;
}

function formatPoiAddress(tags: Record<string, string>): string {
  const street =
    tags["addr:street"] ||
    tags["addr:place"] ||
    undefined;
  const number = tags["addr:housenumber"];
  const city = tags["addr:city"] || tags["addr:suburb"];
  
  // Make street number more prominent by bolding it
  const streetLine =
    street && number ? `${street} <b>${number}</b>` : street || number || undefined;

  const parts = [streetLine, city].filter(Boolean);
  if (parts.length) return parts.join(", ");

  // Fallback: humanize the primary tag
  if (tags.amenity) return tags.amenity.replace(/_/g, " ");
  if (tags.shop) return `shop · ${tags.shop.replace(/_/g, " ")}`;
  if (tags.tourism) return tags.tourism.replace(/_/g, " ");
  return "Point of interest";
}

export function mapOverpassElements(
  data: OverpassResponse,
  categoryId: PoiCategoryId,
): MapPoi[] {
  const elements = data.elements ?? [];
  const seen = new Set<string>();
  const pois: MapPoi[] = [];

  for (const el of elements) {
    const location = elementLocation(el);
    if (!location) continue;

    const tags = el.tags ?? {};
    const name =
      tags.name ||
      tags["name:en"] ||
      tags["name:he"] ||
      tags.brand ||
      tags.operator;
    if (!name?.trim()) continue; // skip unnamed nodes — not useful as destinations

    const placeId = `osm-${el.type}-${el.id}`;
    if (seen.has(placeId)) continue;
    seen.add(placeId);

    pois.push({
      placeId,
      name: name.trim(),
      address: formatPoiAddress(tags),
      location,
      category: categoryId,
    });
  }

  return pois;
}
