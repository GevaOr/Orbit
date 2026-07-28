"use client";

import { useEffect, useRef } from "react";
import { Header } from "@/components/Header";
import { MapView } from "@/components/MapView";
import { Sidebar } from "@/components/Sidebar";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useOrbitStore } from "@/store/useOrbitStore";

export function OrbitApp() {
  const hydrate = useOrbitStore((s) => s.hydrate);
  const hydrated = useOrbitStore((s) => s.hydrated);
  const source = useOrbitStore((s) => s.source);
  const destinations = useOrbitStore((s) => s.destinations);
  const refreshRoutes = useOrbitStore((s) => s.refreshRoutes);
  const routeControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // After reloading saved places, recompute routes once
  useEffect(() => {
    if (!hydrated || !source || destinations.length === 0) return;

    routeControllerRef.current?.abort();
    routeControllerRef.current = new AbortController();

    refreshRoutes(undefined, routeControllerRef.current.signal).catch(
      () => undefined,
    );

    return () => {
      routeControllerRef.current?.abort();
      routeControllerRef.current = null;
    };
    // Only on initial hydrate
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  useEffect(() => {
    return () => {
      routeControllerRef.current?.abort();
    };
  }, []);

  return (
    <ErrorBoundary
      fallback={
        <div className="flex h-screen w-full flex-col items-center justify-center bg-[var(--background)] text-[var(--foreground)]">
          <div className="max-w-md rounded-2xl border border-red-200 bg-red-50/95 px-6 py-8 text-center shadow-panel backdrop-blur dark:border-red-800 dark:bg-red-900/20">
            <h1 className="text-2xl font-bold text-red-600 dark:text-red-400">
              Something went wrong
            </h1>
            <p className="mt-4 text-sm text-red-700 dark:text-red-300">
              Please refresh the page to try again.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 rounded-xl border border-red-300 bg-red-100 px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-200 dark:border-red-700 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-800/40"
            >
              Refresh Page
            </button>
          </div>
        </div>
      }
      onError={(error) => {
        console.error("App error:", error);
      }}
    >
      <div className="flex h-screen flex-col overflow-hidden bg-[var(--background)] text-[var(--foreground)] transition-colors duration-200">
        <Header />
        <div className="relative flex min-h-0 flex-1">
          <Sidebar />
          <main className="relative min-w-0 flex-1">
            <MapView />
          </main>
        </div>
      </div>
    </ErrorBoundary>
  );
}
