"use client";

import { RouteCard } from "@/components/RouteCard";
import { useOrbitStore } from "@/store/useOrbitStore";

export function DestinationList() {
  const destinations = useOrbitStore((s) => s.destinations);
  const enabledModes = useOrbitStore((s) => s.enabledModes);
  const activeMode = useOrbitStore((s) => s.activeMode);
  const activeDestinationId = useOrbitStore((s) => s.activeDestinationId);
  const setActiveDestination = useOrbitStore((s) => s.setActiveDestination);
  const toggleDestinationVisible = useOrbitStore(
    (s) => s.toggleDestinationVisible,
  );
  const removeDestination = useOrbitStore((s) => s.removeDestination);
  const source = useOrbitStore((s) => s.source);

  if (!source) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        Set a source address first, then add destinations.
      </p>
    );
  }

  if (destinations.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        No destinations yet. Search for a place above to compare travel times.
      </p>
    );
  }

  return (
    <div className="space-y-2.5">
      {destinations.map((dest) => (
        <RouteCard
          key={dest.id}
          destination={dest}
          enabledModes={enabledModes}
          activeMode={activeMode}
          isActive={activeDestinationId === dest.id}
          onSelectAction={() => setActiveDestination(dest.id)}
          onToggleVisibleAction={() => toggleDestinationVisible(dest.id)}
          onRemoveAction={() => removeDestination(dest.id)}
        />
      ))}
    </div>
  );
}
