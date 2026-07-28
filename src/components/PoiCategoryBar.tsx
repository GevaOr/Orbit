"use client";

import {
  Briefcase,
  Building2,
  Bus,
  Church,
  Coffee,
  Dumbbell,
  Fuel,
  GraduationCap,
  Hotel,
  Landmark,
  Loader2,
  ParkingCircle,
  HeartPulse,
  Pill,
  ShoppingBag,
  Store,
  Trees,
  UtensilsCrossed,
  X,
  Banknote,
  Mail,
  BookOpen,
  Film,
} from "lucide-react";
import type { ReactNode } from "react";
import { POI_CATEGORIES, type PoiCategoryId } from "@/lib/types";

const ICONS: Record<PoiCategoryId, ReactNode> = {
  restaurant: <UtensilsCrossed className="h-3.5 w-3.5" />,
  cafe: <Coffee className="h-3.5 w-3.5" />,
  supermarket: <ShoppingBag className="h-3.5 w-3.5" />,
  shop: <Store className="h-3.5 w-3.5" />,
  fuel: <Fuel className="h-3.5 w-3.5" />,
  school: <GraduationCap className="h-3.5 w-3.5" />,
  office: <Briefcase className="h-3.5 w-3.5" />,
  worship: <Church className="h-3.5 w-3.5" />,
  hotel: <Hotel className="h-3.5 w-3.5" />,
  attraction: <Landmark className="h-3.5 w-3.5" />,
  park: <Trees className="h-3.5 w-3.5" />,
  hospital: <HeartPulse className="h-3.5 w-3.5" />,
  pharmacy: <Pill className="h-3.5 w-3.5" />,
  parking: <ParkingCircle className="h-3.5 w-3.5" />,
  transit: <Bus className="h-3.5 w-3.5" />,
  sport: <Dumbbell className="h-3.5 w-3.5" />,
  bank: <Banknote className="h-3.5 w-3.5" />,
  post_office: <Mail className="h-3.5 w-3.5" />,
  library: <BookOpen className="h-3.5 w-3.5" />,
  cinema: <Film className="h-3.5 w-3.5" />,
};

type PoiCategoryBarProps = {
  activeCategory: PoiCategoryId | null;
  loading?: boolean;
  count?: number;
  onSelectAction: (id: PoiCategoryId | null) => void;
};

export function PoiCategoryBar({
  activeCategory,
  loading,
  count,
  onSelectAction,
}: PoiCategoryBarProps) {
  return (
    <div className="pointer-events-auto flex max-w-full flex-col gap-1.5">
      <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/80 bg-white/95 p-1 shadow-panel backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <span className="hidden shrink-0 items-center gap-1 px-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400 sm:inline-flex">
          <Building2 className="h-3 w-3" />
          Explore
        </span>
        {POI_CATEGORIES.map((cat) => {
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectAction(active ? null : cat.id)}
              title={active ? `Hide ${cat.label}` : `Show ${cat.label} on map`}
              className={
                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition " +
                (active
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100")
              }
            >
              <span style={{ color: active ? "#fff" : cat.color }}>
                {ICONS[cat.id]}
              </span>
              <span className="hidden md:inline">{cat.label}</span>
              <span className="md:hidden">{cat.shortLabel ?? cat.label}</span>
            </button>
          );
        })}
        {activeCategory && (
          <button
            type="button"
            onClick={() => onSelectAction(null)}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2 text-xs text-slate-500 hover:bg-slate-100"
            title="Clear POI layer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      {activeCategory && (
        <div className="self-start rounded-lg border border-slate-200/80 bg-white/95 px-2.5 py-1 text-[11px] text-slate-500 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-400">
          {loading ? (
            <span className="inline-flex items-center gap-1.5">
              <Loader2 className="h-3 w-3 animate-spin" />
              Loading places from OpenStreetMap…
            </span>
          ) : (
            <span>
              {count ?? 0} places · click a pin to set source or destination ·
              zoom in if empty
            </span>
          )}
        </div>
      )}
    </div>
  );
}
