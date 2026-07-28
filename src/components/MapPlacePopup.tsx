"use client";

import { Loader2, MapPin, Plus, X } from "lucide-react";
import { Popup } from "react-map-gl/maplibre";
import type { SearchResult } from "@/lib/types";

export type MapPickState =
  | {
      status: "loading";
      location: { lat: number; lng: number };
    }
  | {
      status: "ready";
      place: SearchResult;
    }
  | {
      status: "error";
      location: { lat: number; lng: number };
      message: string;
    };

type MapPlacePopupProps = {
  pick: MapPickState;
  onClose: () => void;
  onSetSource: (place: SearchResult) => void;
  onAddDestination: (place: SearchResult) => void;
};

export function MapPlacePopup({
  pick,
  onClose,
  onSetSource,
  onAddDestination,
}: MapPlacePopupProps) {
  const location =
    pick.status === "ready" ? pick.place.location : pick.location;

  return (
    <Popup
      longitude={location.lng}
      latitude={location.lat}
      anchor="bottom"
      offset={16}
      closeOnClick={false}
      closeButton={false}
      maxWidth="280px"
      className="orbit-map-popup"
      onClose={onClose}
    >
      <div className="min-w-[220px] p-1 text-[var(--foreground)]">
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent-600 dark:text-accent-400" />
            <div className="min-w-0">
              {pick.status === "loading" && (
                <p className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Looking up place…
                </p>
              )}
              {pick.status === "error" && (
                <>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Dropped pin</p>
                  <p className="mt-0.5 text-xs text-red-600 dark:text-red-400">{pick.message}</p>
                  <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                    {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
                  </p>
                </>
              )}
              {pick.status === "ready" && (
                <>
                  <p className="text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100">
                    {pick.place.name}
                  </p>
                  {pick.place.address !== pick.place.name && (
                    <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-slate-500 dark:text-slate-400">
                      {pick.place.address}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            aria-label="Close"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            disabled={pick.status === "loading"}
            onClick={() => {
              if (pick.status === "ready") onSetSource(pick.place);
              else if (pick.status === "error") {
                onSetSource({
                  placeId: `pin_${location.lat}_${location.lng}`,
                  name: "Dropped pin",
                  address: `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`,
                  location,
                });
              }
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-accent-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-accent-700 dark:hover:bg-accent-600"
          >
            <MapPin className="h-3.5 w-3.5" />
            Set as source
          </button>
          <button
            type="button"
            disabled={pick.status === "loading"}
            onClick={() => {
              if (pick.status === "ready") onAddDestination(pick.place);
              else if (pick.status === "error") {
                onAddDestination({
                  placeId: `pin_${location.lat}_${location.lng}`,
                  name: "Dropped pin",
                  address: `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`,
                  location,
                });
              }
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add as destination
          </button>
        </div>
      </div>
    </Popup>
  );
}
