"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Loader2, MapPin, Search, X } from "lucide-react";
import type { Place, SearchResult } from "@/lib/types";

type AddressInputProps = {
  label: string;
  placeholder?: string;
  /** Selected place title (street + number, or POI name) */
  valueLabel?: string;
  /** Optional short secondary line (neighbourhood, city) */
  valueSubtext?: string;
  onSelectAction: (place: Omit<Place, "id">) => void;
  onClearAction?: () => void;
  icon?: "source" | "search";
};

export function AddressInput({
  label,
  placeholder = "Search address or place…",
  valueLabel,
  valueSubtext,
  onSelectAction,
  onClearAction,
  icon = "search",
}: AddressInputProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  // Debounced Nominatim search via our free proxy
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;

    let cancelled = false;

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        const data = (await res.json()) as {
          results?: SearchResult[];
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error || "Search failed");
          setResults([]);
        } else {
          setResults(data.results ?? []);
          setOpen(true);
          setActiveIndex(-1);
        }
      } catch {
        if (!cancelled) {
          setError("Search failed");
          setResults([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const pick = useCallback(
    (item: SearchResult) => {
      onSelectAction({
        name: item.name,
        address: item.address,
        location: item.location,
        placeId: item.placeId,
      });
      setQuery("");
      setResults([]);
      setOpen(false);
      setActiveIndex(-1);
    },
    [onSelectAction],
  );

  // When a value is already selected (e.g. single source), hide the search box
  // so it doesn't look like a second slot. Clear to search again.
  const showSearch = !valueLabel;

  return (
    <div className="space-y-1.5" ref={rootRef}>
      <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </label>

      {valueLabel ? (
        <div className="flex items-start gap-2 rounded-xl border border-orbit-200 bg-orbit-50 px-3 py-2.5">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orbit-600" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100">
              {valueLabel}
            </p>
            {valueSubtext && valueSubtext !== valueLabel ? (
              <p className="mt-0.5 text-xs leading-snug text-slate-500">
                {valueSubtext}
              </p>
            ) : null}
          </div>
          {onClearAction && (
            <button
              type="button"
              onClick={onClearAction}
              className="rounded-md p-1 text-slate-400 transition hover:bg-white hover:text-slate-700"
              aria-label="Clear and change"
              title="Clear and choose a different place"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ) : null}

      {showSearch && (
        <>
          <div className="relative">
            {icon === "source" ? (
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            ) : (
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            )}
            <input
              type="text"
              value={query}
              placeholder={placeholder}
              autoComplete="off"
              role="combobox"
              aria-expanded={open && results.length > 0}
              aria-controls={listId}
              aria-autocomplete="list"
              onChange={(e) => {
                const nextQuery = e.target.value;
                setQuery(nextQuery);
                setOpen(true);
                if (nextQuery.trim().length < 2) {
                  setResults([]);
                  setLoading(false);
                  setError(null);
                  setActiveIndex(-1);
                } else {
                  setLoading(true);
                  setError(null);
                }
              }}
              onFocus={() => {
                if (results.length) setOpen(true);
              }}
              onKeyDown={(e) => {
                if (!open || results.length === 0) return;
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActiveIndex((i) => Math.min(i + 1, results.length - 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActiveIndex((i) => Math.max(i - 1, 0));
                } else if (e.key === "Enter" && activeIndex >= 0) {
                  e.preventDefault();
                  pick(results[activeIndex]);
                } else if (e.key === "Escape") {
                  setOpen(false);
                }
              }}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-accent-400 focus:ring-2 focus:ring-accent-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-accent-500 dark:focus:ring-accent-900/50"
            />
            {loading && (
              <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" />
            )}

            {open && (results.length > 0 || error) && (
              <ul
                id={listId}
                role="listbox"
                className="absolute z-50 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-panel dark:border-slate-800 dark:bg-slate-900 dark:shadow-none"
              >
                {error ? (
                  <li className="px-3 py-2 text-xs text-red-600">{error}</li>
                ) : (
                  results.map((item, index) => (
                    <li
                      key={item.placeId}
                      role="option"
                      aria-selected={index === activeIndex}
                    >
                      <button
                        type="button"
                        className={
                          "flex w-full flex-col gap-0.5 px-3 py-2 text-left transition " +
                          (index === activeIndex
                            ? "bg-orbit-50"
                            : "hover:bg-slate-50")
                        }
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => pick(item)}
                      >
                        <span className="text-sm font-medium text-slate-900">
                          {item.name}
                        </span>
                        <span className="line-clamp-2 text-xs text-slate-500">
                          {item.address}
                        </span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            )}
          </div>
          <p className="text-[11px] text-slate-400">
            Search powered by OpenStreetMap Nominatim
          </p>
        </>
      )}
    </div>
  );
}
