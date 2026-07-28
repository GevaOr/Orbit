/** Identifying User-Agent for free OSM service fair-use policies. */
import { USER_AGENT } from "./config";

export { USER_AGENT as ORBIT_USER_AGENT };

export function parseNumberParam(value: string | null): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
