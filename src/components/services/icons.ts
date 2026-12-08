import type { ComponentType } from "react";
import {
  AirVent, Armchair, Bath, Boxes, Cctv, Droplets, Flame, House, Laptop, Refrigerator,
  Sprout, Truck, WashingMachine, Waves, Wind, Wrench, Zap,
} from "lucide-react";
import type { ServiceId, ShiftId } from "@/lib/site";

/** One icon per service — used by the navbar menu, the overview cards and the service pages. */
export const SERVICE_ICON: Record<ServiceId, ComponentType<{ className?: string }>> = {
  house: House,
  bathroom: Bath,
  garden: Sprout,
  waterTank: Droplets,
  sump: Waves,
  septic: Truck,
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

/** Shifting services (separate from ServiceId so the hero tour and service pages stay untouched). */
export const SHIFT_ICON: Record<ShiftId, ComponentType<{ className?: string }>> = {
  home: Armchair,
  appliances: Refrigerator,
  goods: Boxes,
};

/** Every service that can appear in the navbar menus. */
export const MENU_ICON = { ...SERVICE_ICON, ...SHIFT_ICON };
