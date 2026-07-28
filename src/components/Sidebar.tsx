"use client";

import { useCallback } from "react";
import { X } from "lucide-react";
import { AddressInput } from "@/components/AddressInput";
import { DestinationList } from "@/components/DestinationList";
import type { Place } from "@/lib/types";
import { useOrbitStore } from "@/store/useOrbitStore";

export function Sidebar() {
  const sidebarOpen = useOrbitStore((s) => s.sidebarOpen);
  const setSidebarOpen = useOrbitStore((s) => s.setSidebarOpen);
  const source = useOrbitStore((s) => s.source);
  const setSource = useOrbitStore((s) => s.setSource);
  const addDestination = useOrbitStore((s) => s.addDestination);
  const destinations = useOrbitStore((s) => s.destinations);

  const handleSource = useCallback(
    (place: Omit<Place, "id">) => setSource(place),
    [setSource],
  );

  const handleDestination = useCallback(
    (place: Omit<Place, "id">) => {
      addDestination(place);
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        setSidebarOpen(false);
      }
    },
    [addDestination, setSidebarOpen],
  );

  return (
    <>
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={
          "fixed inset-y-0 left-0 z-40 flex w-[min(100%,22rem)] flex-col border-r border-slate-200 bg-white shadow-panel transition-transform duration-200 lg:static lg:z-0 lg:w-[22rem] lg:translate-x-0 lg:shadow-none dark:border-slate-800 dark:bg-slate-900 dark:shadow-none " +
          (sidebarOpen ? "translate-x-0" : "-translate-x-full")
        }
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 lg:hidden dark:border-slate-800">
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Places
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="orbit-scroll flex-1 space-y-5 overflow-y-auto p-4">
          <AddressInput
            label="Source"
            placeholder="Home, office, starting point…"
            valueLabel={source?.name}
            valueSubtext={
              source && source.address !== source.name
                ? source.address
                : undefined
            }
            onSelectAction={handleSource}
            onClearAction={source ? () => setSource(null) : undefined}
            icon="source"
          />

          <AddressInput
            label="Add destination"
            placeholder="School, supermarket, address…"
            onSelectAction={handleDestination}
          />

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Destinations
              </h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {destinations.length}
              </span>
            </div>
            <DestinationList />
          </div>
        </div>

        <div className="border-t border-slate-100 px-4 py-3 text-[11px] leading-relaxed text-slate-400">
          Click the map to pin a place as source or destination. Destination
          cards focus routes; eye icon hides pins. Modes: left-click view,
          right-click toggle.
        </div>
      </aside>
    </>
  );
}
