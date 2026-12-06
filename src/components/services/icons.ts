import type { ComponentType } from "react";
import {
  AirVent, Bath, Cctv, Droplets, Flame, House, Laptop, Refrigerator,
  Sprout, Truck, WashingMachine, Waves, Wind, Wrench, Zap,
} from "lucide-react";
import type { ServiceId } from "@/lib/site";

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
