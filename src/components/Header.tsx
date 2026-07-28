"use client";

import { Menu, Orbit, Trash2 } from "lucide-react";
import { ModeToggle } from "@/components/ModeToggle";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useOrbitStore } from "@/store/useOrbitStore";

export function Header() {
  const sidebarOpen = useOrbitStore((s) => s.sidebarOpen);
  const setSidebarOpen = useOrbitStore((s) => s.setSidebarOpen);
  const clearAll = useOrbitStore((s) => s.clearAll);
  const hasData = useOrbitStore(
    (s) => Boolean(s.source) || s.destinations.length > 0,
  );

  return (
    <header className="z-20 flex items-center gap-3 border-b border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur transition-colors duration-200 sm:px-4 dark:border-slate-800 dark:bg-slate-900/95">
      <button
        type="button"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 lg:hidden"
        aria-label="Toggle sidebar"
      >
        <Menu className="h-4 w-4" />
      </button>

      <div className="flex min-w-0 items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orbit-600 text-white shadow-sm">
          <Orbit className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold tracking-tight text-slate-900 sm:text-base dark:text-slate-100">
            Orbit
          </h1>
          <p className="hidden text-xs text-slate-500 sm:block dark:text-slate-400">
            One source · many destinations · free maps
          </p>
        </div>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <ThemeToggle />
        <ModeToggle />
        {hasData && (
          <button
            type="button"
            onClick={() => {
              if (confirm("Clear source and all destinations?")) clearAll();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        )}
      </div>
    </header>
  );
}
