import type { ComponentType } from "react";
import {
  AirVent,
  Bath,
  Cctv,
  Droplets,
  Flame,
  Grid2x2,
  House,
  Laptop,
  Refrigerator,
  Sprout,
  Truck,
  WashingMachine,
  Waves,
  Wind,
  Wrench,
  Zap,
  type LucideProps,
} from "lucide-react";
import { TOUR, type TourCategory } from "@/components/three/tour";
import type { ServiceId } from "@/lib/site";

/** Name colour in the tour chip — one distinct, readable hue per service */
export const SERVICE_COLOR: Record<ServiceId, string> = {
  garden: "#15803d", // leaf green
  sump: "#0f766e", // deep-water teal
  waterTank: "#0369a1", // clear sky-water blue
  acRo: "#1e3a8a", // cool-air navy
  washingMachine: "#4f46e5", // laundry indigo
  house: "#7e22ce", // sparkle violet
  laptop: "#a21caf", // screen-glow magenta
  bathroom: "#be185d", // fresh rose
  gasStove: "#dc2626", // flame red
  plumbing: "#c2410c", // copper-pipe orange
  septic: "#713f12", // earthy brown
  electrical: "#a16207", // electric gold
  cctv: "#4d7c0f", // camera olive
  fridge: "#475569", // steel grey-blue
  chimney: "#1c1917", // smoke charcoal
  glassRoof: "#155e75", // glass cyan (not in the tour)
};

export const SERVICE_ICONS: Record<ServiceId, ComponentType<LucideProps>> = {
  house: House,
  bathroom: Bath,
  garden: Sprout,
  waterTank: Droplets,
  sump: Waves,
  septic: Truck,
  glassRoof: Grid2x2,
  electrical: Zap,
  plumbing: Wrench,
  acRo: AirVent,
  washingMachine: WashingMachine,
  fridge: Refrigerator,
  gasStove: Flame,
  chimney: Wind,
  cctv: Cctv,
  laptop: Laptop,
};

export const TOUR_CATEGORIES: readonly TourCategory[] = ["cleaning", "technical"];

type CategoryStop = { id: ServiceId; index: number };
type CategoryInfo = { first: number; stops: readonly CategoryStop[] };

const categoryInfo = (c: TourCategory): CategoryInfo => {
  const stops = TOUR.flatMap((s, index) => (s.category === c ? [{ id: s.id, index }] : []));
  return { first: stops[0]?.index ?? 0, stops };
};

/** Per-category stops (with their global tour index) — computed once, not on every tour tick */
export const CATEGORY_INFO: Record<TourCategory, CategoryInfo> = {
  cleaning: categoryInfo("cleaning"),
  technical: categoryInfo("technical"),
};

/** Wraps any index into the tour */
export const wrapStep = (index: number) => ((index % TOUR.length) + TOUR.length) % TOUR.length;
