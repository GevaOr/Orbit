import type { LatLng } from "./types";

/** Stable key for a set of map points (ignores route metrics). */
export function pointsFingerprint(
  source: LatLng | null | undefined,
  destinations: Array<{ id: string; visible: boolean; location: LatLng }>,
): string {
  const parts: string[] = [];
  if (source) {
    parts.push(`s:${source.lat.toFixed(5)},${source.lng.toFixed(5)}`);
  }
  for (const d of destinations) {
    if (!d.visible) continue;
    parts.push(
      `d:${d.id}:${d.location.lat.toFixed(5)},${d.location.lng.toFixed(5)}`,
    );
  }
  return parts.join("|");
}

export function sameLocation(a: LatLng, b: LatLng, digits = 5): boolean {
  return (
    a.lat.toFixed(digits) === b.lat.toFixed(digits) &&
    a.lng.toFixed(digits) === b.lng.toFixed(digits)
  );
}
