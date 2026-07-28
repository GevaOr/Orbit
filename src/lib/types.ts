/** Free-stack modes (OSRM). Global public transit isn't available without a paid feed. */
export type TravelMode = "WALKING" | "DRIVING" | "CYCLING" | "TRANSIT";

export type LatLng = {
  lat: number;
  lng: number;
};

export type Place = {
  id: string;
  name: string;
  address: string;
  location: LatLng;
  placeId?: string;
};

export type RouteMetrics = {
  distanceText: string;
  distanceMeters: number;
  durationText: string;
  durationSeconds: number;
  path: LatLng[];
  summary?: string;
  transitDetails?: TransitLeg[];
};

export type TransitLeg = {
  mode: string;
  route: string;
  from: string;
  to: string;
  departure: string;
  arrival: string;
};

export type Destination = Place & {
  visible: boolean;
  color: string;
  routes: Partial<Record<TravelMode, RouteMetrics | null>>;
  loading: boolean;
  error?: string;
};

export type SearchResult = {
  placeId: string;
  name: string;
  address: string;
  location: LatLng;
  /** Optional POI category when from Overpass */
  category?: PoiCategoryId;
};

/**
 * Allowlisted map POI categories (Overpass / OSM tags).
 * Aligned with Orbit use-cases: school, work, errands, worship, landmarks, etc.
 */
export type PoiCategoryId =
  | "restaurant"
  | "cafe"
  | "hotel"
  | "shop"
  | "supermarket"
  | "fuel"
  | "pharmacy"
  | "school"
  | "office"
  | "worship"
  | "attraction"
  | "park"
  | "hospital"
  | "parking"
  | "transit"
  | "sport"
  | "bank"
  | "post_office"
  | "library"
  | "cinema";

export type PoiTagFilter =
  | { key: string; value: string }
  /** Match any value for this key, e.g. any `shop=*` */
  | { key: string; value: "*" };

export type PoiCategory = {
  id: PoiCategoryId;
  label: string;
  shortLabel?: string;
  /** OSM tag filters — only from this allowlist (never raw user input) */
  tags: PoiTagFilter[];
  color: string;
};

export const POI_CATEGORIES: PoiCategory[] = [
  {
    id: "restaurant",
    label: "Restaurants",
    shortLabel: "Food",
    tags: [{ key: "amenity", value: "restaurant" }],
    color: "#ef4444",
  },
  {
    id: "cafe",
    label: "Cafés & fast food",
    shortLabel: "Café",
    tags: [
      { key: "amenity", value: "cafe" },
      { key: "amenity", value: "fast_food" },
      { key: "amenity", value: "ice_cream" },
    ],
    color: "#f97316",
  },
  {
    id: "supermarket",
    label: "Supermarkets",
    shortLabel: "Grocery",
    tags: [
      { key: "shop", value: "supermarket" },
      { key: "shop", value: "convenience" },
      { key: "shop", value: "greengrocer" },
      { key: "shop", value: "bakery" },
    ],
    color: "#22c55e",
  },
  {
    id: "shop",
    label: "Shops",
    tags: [
      { key: "shop", value: "clothes" },
      { key: "shop", value: "mall" },
      { key: "shop", value: "department_store" },
      { key: "shop", value: "electronics" },
      { key: "shop", value: "hardware" },
      { key: "shop", value: "books" },
    ],
    color: "#3b82f6",
  },
  {
    id: "fuel",
    label: "Gas stations",
    shortLabel: "Gas",
    tags: [
      { key: "amenity", value: "fuel" },
      { key: "amenity", value: "charging_station" },
    ],
    color: "#eab308",
  },
  {
    id: "school",
    label: "Schools",
    tags: [
      { key: "amenity", value: "school" },
      { key: "amenity", value: "kindergarten" },
      { key: "amenity", value: "college" },
      { key: "amenity", value: "university" },
    ],
    color: "#6366f1",
  },
  {
    id: "office",
    label: "Workplaces",
    shortLabel: "Work",
    tags: [
      { key: "office", value: "company" },
      { key: "office", value: "coworking" },
      { key: "amenity", value: "coworking_space" },
      { key: "office", value: "government" },
      { key: "office", value: "it" },
    ],
    color: "#0ea5e9",
  },
  {
    id: "worship",
    label: "Places of worship",
    shortLabel: "Worship",
    tags: [{ key: "amenity", value: "place_of_worship" }],
    color: "#a855f7",
  },
  {
    id: "hotel",
    label: "Hotels",
    tags: [
      { key: "tourism", value: "hotel" },
      { key: "tourism", value: "guest_house" },
      { key: "tourism", value: "hostel" },
      { key: "tourism", value: "motel" },
    ],
    color: "#8b5cf6",
  },
  {
    id: "attraction",
    label: "Attractions",
    shortLabel: "Sights",
    tags: [
      { key: "tourism", value: "attraction" },
      { key: "tourism", value: "museum" },
      { key: "tourism", value: "viewpoint" },
      { key: "tourism", value: "zoo" },
      { key: "tourism", value: "gallery" },
      { key: "historic", value: "monument" },
      { key: "historic", value: "castle" },
    ],
    color: "#ec4899",
  },
  {
    id: "park",
    label: "Parks",
    tags: [
      { key: "leisure", value: "park" },
      { key: "leisure", value: "garden" },
      { key: "leisure", value: "playground" },
    ],
    color: "#16a34a",
  },
  {
    id: "hospital",
    label: "Hospitals",
    shortLabel: "Health",
    tags: [
      { key: "amenity", value: "hospital" },
      { key: "amenity", value: "clinic" },
      { key: "amenity", value: "doctors" },
    ],
    color: "#dc2626",
  },
  {
    id: "pharmacy",
    label: "Pharmacies",
    shortLabel: "Pharmacy",
    tags: [{ key: "amenity", value: "pharmacy" }],
    color: "#14b8a6",
  },
  {
    id: "parking",
    label: "Parking",
    tags: [
      { key: "amenity", value: "parking" },
      { key: "amenity", value: "parking_entrance" },
    ],
    color: "#64748b",
  },
  {
    id: "transit",
    label: "Transit stops",
    shortLabel: "Transit",
    tags: [
      { key: "highway", value: "bus_stop" },
      { key: "railway", value: "station" },
      { key: "railway", value: "tram_stop" },
      { key: "railway", value: "subway_entrance" },
      { key: "public_transport", value: "station" },
    ],
    color: "#7c3aed",
  },
  {
    id: "sport",
    label: "Sports & gyms",
    shortLabel: "Sport",
    tags: [
      { key: "leisure", value: "fitness_centre" },
      { key: "leisure", value: "sports_centre" },
      { key: "leisure", value: "stadium" },
      { key: "sport", value: "swimming" },
    ],
    color: "#059669",
  },
  {
    id: "bank",
    label: "Banks & ATMs",
    shortLabel: "Bank",
    tags: [
      { key: "amenity", value: "bank" },
      { key: "amenity", value: "atm" },
    ],
    color: "#1e40af",
  },
  {
    id: "post_office",
    label: "Post offices",
    shortLabel: "Post",
    tags: [{ key: "amenity", value: "post_office" }],
    color: "#dc2626",
  },
  {
    id: "library",
    label: "Libraries",
    tags: [{ key: "amenity", value: "library" }],
    color: "#7c3aed",
  },
  {
    id: "cinema",
    label: "Cinemas",
    tags: [
      { key: "amenity", value: "cinema" },
      { key: "amenity", value: "movie_theater" },
    ],
    color: "#ea580c",
  },
];

export type MapPoi = SearchResult & {
  category: PoiCategoryId;
};

export type BBox = {
  south: number;
  west: number;
  north: number;
  east: number;
};

export type OrbitPersistedState = {
  source: Place | null;
  destinations: Destination[];
  enabledModes: TravelMode[];
  activeDestinationId: string | null;
};

export const TRAVEL_MODES: TravelMode[] = ["WALKING", "DRIVING", "CYCLING"];

export const MODE_LABELS: Record<TravelMode, string> = {
  WALKING: "Walk",
  DRIVING: "Car",
  CYCLING: "Bike",
  TRANSIT: "Public Transport"
};

export const MODE_COLORS: Record<TravelMode, string> = {
  WALKING: "#22c55e",
  DRIVING: "#3381ff",
  CYCLING: "#a855f7",
  TRANSIT: "#c5b808",
};

/**
 * FOSSGIS OSRM instances (free, multi-profile).
 * project-osrm.org only hosts car — foot/bike there return car times.
 * Path still contains `/driving/` by OSRM convention; the host path selects the profile.
 *
 * Note: These endpoints are now configurable via src/lib/config.ts
 * and can be overridden via environment variables for self-hosting.
 */
export const OSRM_ENDPOINTS: Record<Exclude<TravelMode, 'TRANSIT'>, string> = {
  WALKING: "https://routing.openstreetmap.de/routed-foot/route/v1/driving",
  DRIVING: "https://routing.openstreetmap.de/routed-car/route/v1/driving",
  CYCLING: "https://routing.openstreetmap.de/routed-bike/route/v1/driving",
};

export const DESTINATION_COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#14b8a6",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
];

// Note: hospital and post_office both use #dc2626 - this is intentional for consistency
// but could be updated if more distinct colors are needed
