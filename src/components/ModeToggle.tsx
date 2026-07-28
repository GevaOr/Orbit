"use client";

import type { ReactNode } from "react";
import { Bike, Car, Footprints, Train } from "lucide-react";
import { MODE_LABELS, TRAVEL_MODES, type TravelMode } from "@/lib/types";
import { useOrbitStore } from "@/store/useOrbitStore";

const ICONS: Record<TravelMode, ReactNode> = {
  WALKING: <Footprints className="h-3.5 w-3.5" />,
  DRIVING: <Car className="h-3.5 w-3.5" />,
  CYCLING: <Bike className="h-3.5 w-3.5" />,
  TRANSIT: <Train className="h-3.5 w-3.5" />,
};

export function ModeToggle() {
  const enabledModes = useOrbitStore((s) => s.enabledModes);
  const activeMode = useOrbitStore((s) => s.activeMode);
  const toggleMode = useOrbitStore((s) => s.toggleMode);
  const setActiveMode = useOrbitStore((s) => s.setActiveMode);

  return (
    <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-900">
      {TRAVEL_MODES.map((mode) => {
        const enabled = enabledModes.includes(mode);
        const active = activeMode === mode;
        return (
          <div key={mode} className="flex items-center">
            <button
              type="button"
              onClick={() => {
                if (!enabled) {
                  toggleMode(mode);
                  setActiveMode(mode);
                  return;
                }
                setActiveMode(mode);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                toggleMode(mode);
              }}
              title={
                enabled
                  ? `${MODE_LABELS[mode]} (right-click to toggle off)`
                  : `Enable ${MODE_LABELS[mode]}`
              }
              className={
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition " +
                (active && enabled
                  ? "bg-white text-accent-700 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-accent-400 dark:ring-slate-800"
                  : enabled
                    ? "text-slate-600 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-800/50"
                    : "text-slate-400 line-through opacity-60 hover:opacity-100 dark:text-slate-600 dark:hover:opacity-100")
              }
            >
              {ICONS[mode]}
              <span className="hidden sm:inline">{MODE_LABELS[mode]}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
