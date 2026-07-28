"use client";

import type { ReactNode } from "react";
import {
  Bike,
  Car,
  Eye,
  EyeOff,
  Footprints,
  Loader2,
  Trash2,
} from "lucide-react";
import {
  MODE_LABELS,
  type Destination,
  type TravelMode,
} from "@/lib/types";

const ICONS: Record<TravelMode, ReactNode> = {
  WALKING: <Footprints className="h-4 w-4" />,
  DRIVING: <Car className="h-4 w-4" />,
  CYCLING: <Bike className="h-4 w-4" />,
  TRANSIT: null,
};

type RouteCardProps = {
  destination: Destination;
  enabledModes: TravelMode[];
  activeMode: TravelMode;
  isActive: boolean;
  onSelectAction: () => void;
  onToggleVisibleAction: () => void;
  onRemoveAction: () => void;
};

export function RouteCard({
  destination,
  enabledModes,
  activeMode,
  isActive,
  onSelectAction,
  onToggleVisibleAction,
  onRemoveAction,
}: RouteCardProps) {
  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onSelectAction}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelectAction();
        }
      }}
      className={
        "group cursor-pointer rounded-xl border bg-white p-3 shadow-sm transition dark:bg-slate-900 dark:shadow-none " +
        (isActive
          ? "border-accent-300 ring-2 ring-accent-100 dark:border-accent-600 dark:ring-accent-900/50"
          : "border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700") +
        (destination.visible ? "" : " opacity-60")
      }
    >
      <div className="flex items-start gap-2.5">
        <span
          className="mt-1 h-3 w-3 shrink-0 rounded-full ring-2 ring-white shadow"
          style={{ backgroundColor: destination.color }}
          aria-hidden
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {destination.name}
              </h3>
              {destination.address !== destination.name && (
                <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                  {destination.address}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleVisibleAction();
                }}
                className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300"
                title={destination.visible ? "Hide on map" : "Show on map"}
              >
                {destination.visible ? (
                  <Eye className="h-3.5 w-3.5" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveAction();
                }}
                className="rounded-md p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:text-slate-500 dark:hover:bg-red-900/50 dark:hover:text-red-400"
                title="Remove"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {destination.loading ? (
            <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Calculating routes…
            </div>
          ) : destination.error ? (
            <p className="mt-3 text-xs text-red-600 dark:text-red-400">
              {destination.error}
            </p>
          ) : (
            <ul className="mt-3 space-y-1.5">
              {enabledModes.map((mode) => {
                const route = destination.routes[mode];
                const highlight = mode === activeMode;
                return (
                  <li
                    key={mode}
                    className={
                      "flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs " +
                      (highlight
                        ? "bg-slate-50 font-medium dark:bg-slate-800/50"
                        : "")
                    }
                  >
                    <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                      {ICONS[mode]}
                      {MODE_LABELS[mode]}
                    </span>
                    {route ? (
                      <span className="tabular-nums text-slate-800 dark:text-slate-100">
                        {route.durationText}
                        <span className="mx-1 text-slate-300 dark:text-slate-500">
                          ·
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {route.distanceText}
                        </span>
                      </span>
                    ) : (
                      <span className="text-slate-400 dark:text-slate-500">
                        —
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </article>
  );
}
