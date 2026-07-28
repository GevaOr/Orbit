"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Map, {
  Layer,
  Marker,
  NavigationControl,
  Source,
  type MapRef,
} from "react-map-gl/maplibre";
import type { MapLayerMouseEvent } from "maplibre-gl";
import type { FeatureCollection, LineString } from "geojson";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  MapPlacePopup,
  type MapPickState,
} from "@/components/MapPlacePopup";
import { PoiCategoryBar } from "@/components/PoiCategoryBar";
import { pointsFingerprint } from "@/lib/geo";
import { nameFromMapFeatures, reverseGeocode } from "@/lib/geocode";
import {
  MODE_COLORS,
  POI_CATEGORIES,
  type MapPoi,
  type PoiCategoryId,
  type SearchResult,
} from "@/lib/types";
import { useOrbitStore } from "@/store/useOrbitStore";

const DEFAULT_CENTER = { latitude: 32.0853, longitude: 34.7818 }; // Tel Aviv
const DEFAULT_ZOOM = 12;

/** Free vector basemap — no API key */
const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

function Pin({ color, active = false }: { color: string; active?: boolean }) {
  const size = active ? 18 : 14;
  return (
    <div
      className="rounded-full border-2 border-white shadow-md"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        boxShadow: active ? `0 0 0 3px ${color}55` : undefined,
      }}
    />
  );
}

export function MapView() {
  const mapRef = useRef<MapRef>(null);
  const pickRequestId = useRef(0);
  const poiRequestId = useRef(0);
  const [pick, setPick] = useState<MapPickState | null>(null);
  const [poiCategory, setPoiCategory] = useState<PoiCategoryId | null>(null);
  const [pois, setPois] = useState<MapPoi[]>([]);
  const [poisLoading, setPoisLoading] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [viewEpoch, setViewEpoch] = useState(0);

  const source = useOrbitStore((s) => s.source);
  const destinations = useOrbitStore((s) => s.destinations);
  const activeMode = useOrbitStore((s) => s.activeMode);
  const activeDestinationId = useOrbitStore((s) => s.activeDestinationId);
  const setActiveDestination = useOrbitStore((s) => s.setActiveDestination);
  const setSource = useOrbitStore((s) => s.setSource);
  const addDestination = useOrbitStore((s) => s.addDestination);

  const poiColor = useMemo(
    () => POI_CATEGORIES.find((c) => c.id === poiCategory)?.color ?? "#64748b",
    [poiCategory],
  );

  // Load OSM POIs for the selected category in the current map bounds
  useEffect(() => {
    if (!poiCategory || !mapReady) {
      setPois([]);
      setPoisLoading(false);
      return;
    }

    const map = mapRef.current?.getMap();
    if (!map) return;

    let cancelled = false;
    const requestId = ++poiRequestId.current;

    const timer = window.setTimeout(async () => {
      const bounds = map.getBounds();
      const params = new URLSearchParams({
        category: poiCategory,
        south: String(bounds.getSouth()),
        west: String(bounds.getWest()),
        north: String(bounds.getNorth()),
        east: String(bounds.getEast()),
      });

      setPoisLoading(true);
      try {
        const res = await fetch(`/api/pois?${params.toString()}`);
        const data = (await res.json()) as {
          pois?: MapPoi[];
          error?: string;
        };
        if (cancelled || requestId !== poiRequestId.current) return;
        setPois(data.pois ?? []);
      } catch {
        if (!cancelled && requestId === poiRequestId.current) {
          setPois([]);
        }
      } finally {
        if (!cancelled && requestId === poiRequestId.current) {
          setPoisLoading(false);
        }
      }
    }, 450);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [poiCategory, mapReady, viewEpoch]);

  const openPoi = useCallback((poi: MapPoi) => {
    setPick({
      status: "ready",
      place: {
        placeId: poi.placeId,
        name: poi.name,
        address: poi.address,
        location: poi.location,
        category: poi.category,
      },
    });
  }, []);

  const handleMapClick = useCallback(async (e: MapLayerMouseEvent) => {
    // Ignore clicks that originated on our custom markers / UI
    const target = e.originalEvent.target as HTMLElement | null;
    if (target?.closest?.("button, .maplibregl-ctrl, .orbit-map-popup")) {
      return;
    }

    const location = { lat: e.lngLat.lat, lng: e.lngLat.lng };
    const requestId = ++pickRequestId.current;
    setPick({ status: "loading", location });

    // Prefer a named POI/label under the cursor when the style exposes one
    let preferredName: string | undefined;
    try {
      const map = mapRef.current?.getMap();
      if (map) {
        const features = map.queryRenderedFeatures(e.point);
        preferredName = nameFromMapFeatures(features);
      }
    } catch {
      // query can fail mid-style-load — reverse geocode still works
    }

    try {
      const place = await reverseGeocode(location, preferredName);
      if (requestId !== pickRequestId.current) return;
      setPick({ status: "ready", place });
    } catch (err) {
      if (requestId !== pickRequestId.current) return;
      setPick({
        status: "error",
        location,
        message:
          err instanceof Error ? err.message : "Could not look up this place",
      });
    }
  }, []);

  const clearPick = useCallback(() => {
    pickRequestId.current += 1;
    setPick(null);
  }, []);

  const applyAsSource = useCallback(
    (place: SearchResult) => {
      setSource({
        name: place.name,
        address: place.address,
        location: place.location,
        placeId: place.placeId,
      });
      clearPick();
    },
    [setSource, clearPick],
  );

  const applyAsDestination = useCallback(
    (place: SearchResult) => {
      addDestination({
        name: place.name,
        address: place.address,
        location: place.location,
        placeId: place.placeId,
      });
      clearPick();
    },
    [addDestination, clearPick],
  );

  // Only re-fit when places appear/move/hide — not when route metrics update
  const placesKey = useMemo(
    () => pointsFingerprint(source?.location, destinations),
    [source?.location, destinations],
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !placesKey) return;

    const pts: Array<{ lat: number; lng: number }> = [];
    if (source) pts.push(source.location);
    for (const d of destinations) {
      if (d.visible) pts.push(d.location);
    }
    if (pts.length === 0) return;

    if (pts.length === 1) {
      map.flyTo({
        center: [pts[0].lng, pts[0].lat],
        zoom: 14,
        duration: 600,
      });
      return;
    }

    const lngs = pts.map((p) => p.lng);
    const lats = pts.map((p) => p.lat);
    map.fitBounds(
      [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ],
      { padding: 72, duration: 600 },
    );
    // placesKey encodes source + visible destination locations
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placesKey]);

  // Focus active destination + source when selection changes (not on route refresh)
  const activeDestLocation = destinations.find(
    (d) => d.id === activeDestinationId && d.visible,
  )?.location;

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !source || !activeDestLocation) return;

    map.fitBounds(
      [
        [
          Math.min(source.location.lng, activeDestLocation.lng),
          Math.min(source.location.lat, activeDestLocation.lat),
        ],
        [
          Math.max(source.location.lng, activeDestLocation.lng),
          Math.max(source.location.lat, activeDestLocation.lat),
        ],
      ],
      { padding: 96, duration: 500 },
    );
    // Intentionally omit `source` / `activeDestLocation` objects — keyed on ids/coords above
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    source?.id,
    source?.location.lat,
    source?.location.lng,
    activeDestinationId,
    activeDestLocation?.lat,
    activeDestLocation?.lng,
  ]);

  const routeGeojson = useMemo((): FeatureCollection<LineString> => {
    const features = destinations
      .filter((d) => d.visible)
      .map((dest) => {
        const route = dest.routes[activeMode];
        if (!route?.path?.length) return null;
        const isActive = dest.id === activeDestinationId;
        return {
          type: "Feature" as const,
          properties: {
            id: dest.id,
            color: isActive ? dest.color : MODE_COLORS[activeMode],
            width: isActive ? 6 : 4,
            opacity: isActive ? 0.95 : 0.45,
            active: isActive,
          },
          geometry: {
            type: "LineString" as const,
            coordinates: route.path.map((p) => [p.lng, p.lat]),
          },
        };
      })
      .filter((f): f is NonNullable<typeof f> => f != null);

    return { type: "FeatureCollection", features };
  }, [destinations, activeMode, activeDestinationId]);

  const pickLocation =
    pick == null
      ? null
      : pick.status === "ready"
        ? pick.place.location
        : pick.location;

  return (
    <div className="relative h-full w-full">
      <Map
        ref={mapRef}
        initialViewState={{
          ...DEFAULT_CENTER,
          zoom: DEFAULT_ZOOM,
        }}
        mapStyle={MAP_STYLE}
        style={{ width: "100%", height: "100%" }}
        attributionControl
        cursor="crosshair"
        onClick={handleMapClick}
        onLoad={() => setMapReady(true)}
        onMoveEnd={() => {
          if (poiCategory) setViewEpoch((n) => n + 1);
        }}
      >
        <NavigationControl position="top-right" />

        <Source id="routes" type="geojson" data={routeGeojson}>
          <Layer
            id="routes-line"
            type="line"
            paint={{
              "line-color": ["get", "color"],
              "line-width": ["get", "width"],
              "line-opacity": ["get", "opacity"],
            }}
            layout={{
              "line-cap": "round",
              "line-join": "round",
            }}
          />
        </Source>

        {pois.map((poi) => (
          <Marker
            key={poi.placeId}
            longitude={poi.location.lng}
            latitude={poi.location.lat}
            anchor="center"
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              openPoi(poi);
            }}
          >
            <button
              type="button"
              title={poi.name}
              className="cursor-pointer rounded-full border-2 border-white shadow-md"
              style={{
                width: 12,
                height: 12,
                backgroundColor: poiColor,
              }}
            />
          </Marker>
        ))}

        {source && (
          <Marker
            longitude={source.location.lng}
            latitude={source.location.lat}
            anchor="center"
          >
            <Pin color="#1b5ff5" active />
          </Marker>
        )}

        {destinations
          .filter((d) => d.visible)
          .map((dest) => (
            <Marker
              key={dest.id}
              longitude={dest.location.lng}
              latitude={dest.location.lat}
              anchor="center"
              onClick={(e) => {
                e.originalEvent.stopPropagation();
                setActiveDestination(dest.id);
              }}
            >
              <button type="button" title={dest.name} className="cursor-pointer">
                <Pin
                  color={dest.color}
                  active={dest.id === activeDestinationId}
                />
              </button>
            </Marker>
          ))}

        {pickLocation && (
          <Marker
            longitude={pickLocation.lng}
            latitude={pickLocation.lat}
            anchor="center"
          >
            <div className="relative">
              <span className="absolute inset-0 animate-ping rounded-full bg-orbit-400/50" />
              <Pin color="#0f172a" active />
            </div>
          </Marker>
        )}

        {pick && (
          <MapPlacePopup
            pick={pick}
            onClose={clearPick}
            onSetSource={applyAsSource}
            onAddDestination={applyAsDestination}
          />
        )}
      </Map>

      <div className="pointer-events-none absolute left-3 right-3 top-3 z-10 flex justify-center sm:left-4 sm:right-4">
        <PoiCategoryBar
          activeCategory={poiCategory}
          loading={poisLoading}
          count={pois.length}
          onSelectAction={(id) => {
            setPoiCategory(id);
            if (!id) setPois([]);
          }}
        />
      </div>

      <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-2 sm:right-auto">
        <div className="pointer-events-auto rounded-xl border border-slate-200/80 bg-white/95 px-3 py-2 text-xs shadow-panel backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <div className="mb-1 font-semibold text-slate-700 dark:text-slate-300">Map legend</div>
          <div className="flex flex-col gap-1 text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-orbit-600" />
              Source
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                className="h-0.5 w-5 rounded"
                style={{ backgroundColor: MODE_COLORS[activeMode] }}
              />
              Active mode route ({activeMode.toLowerCase()})
            </span>
            {poiCategory && (
              <span className="inline-flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full border border-white shadow"
                  style={{ backgroundColor: poiColor }}
                />
                OSM places ({poiCategory})
              </span>
            )}
            <span className="text-[11px] text-slate-400">
              Explore categories · click a place or the map to pin
            </span>
          </div>
        </div>
      </div>

      {!source && !pick && !poiCategory && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
          <div className="max-w-sm rounded-2xl border border-slate-200 bg-white/95 px-5 py-4 text-center shadow-panel backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Start with a source
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Search in the sidebar, pick a category above (schools, shops,
              gas…), or click the map and choose <strong>Set as source</strong>.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
