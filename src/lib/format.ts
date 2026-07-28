import type { TravelMode } from "./types";

export function createId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function shortName(name: string, address: string): string {
  const trimmed = name.trim();
  if (trimmed && trimmed !== address) return trimmed;
  return address.split(",")[0]?.trim() || address;
}

export function modeIconLabel(mode: TravelMode): string {
  switch (mode) {
    case "WALKING":
      return "Walk";
    case "DRIVING":
      return "Car";
    case "CYCLING":
      return "Bike";
    case "TRANSIT":
      return "Transit";
  }
}

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return "—";
  if (meters < 1000) return `${Math.round(meters)} m`;
  const km = meters / 1000;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  if (seconds < 30) return "<1 min";
  const totalMin = Math.round(seconds / 60);
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}
