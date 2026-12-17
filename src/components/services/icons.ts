import type { ComponentType } from "react";
import {
  AirVent, Armchair, Bath, BrickWall, Boxes, Building2, Cake, Camera, Cctv, ClipboardList, Heart, Droplets, Flame, Grid2x2, Grid3x3, Hammer, House, Laptop, PaintBucket, PaintRoller,
  Pickaxe, Sparkles, UtensilsCrossed, Refrigerator, Sprout, Store, Truck, WashingMachine, Waves, Wind, Wrench, Zap,
} from "lucide-react";
import type { BuildId, EventId, PestId, RentId, ServiceId, ShiftId } from "@/lib/site";
import { FaMosquito } from "react-icons/fa6";
import { GiAnt, GiLongAntennaeBug, GiMite, GiSnake, GiSpottedBug } from "react-icons/gi";

/** One icon per service — used by the navbar menu, the overview cards and the service pages. */
export const SERVICE_ICON: Record<ServiceId, ComponentType<{ className?: string }>> = {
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

/** Shifting services (separate from ServiceId so the hero tour and service pages stay untouched). */
export const SHIFT_ICON: Record<ShiftId, ComponentType<{ className?: string }>> = {
  home: Armchair,
  appliances: Refrigerator,
  goods: Boxes,
};

/** Pest control services. */
export const PEST_ICON: Record<PestId, ComponentType<{ className?: string }>> = {
  cockroach: GiLongAntennaeBug,
  termite: GiSpottedBug,
  bedbug: GiMite,
  ant: GiAnt,
  snake: GiSnake,
  mosquito: FaMosquito,
};

/** Construction services. */
export const BUILD_ICON: Record<BuildId, ComponentType<{ className?: string }>> = {
  demolition: Pickaxe,
  renovation: Hammer,
  masonry: BrickWall,
  tiles: Grid3x3,
  painting: PaintRoller,
  welding: Flame,
  epoxy: PaintBucket,
};

/** Rental services. */
export const RENT_ICON: Record<RentId, ComponentType<{ className?: string }>> = {
  commercial: Store,
  office: Building2,
  residential: House,
};

/** Event occasions. */
export const EVENT_ICON: Record<EventId, ComponentType<{ className?: string }>> = {
  birthday: Cake,
  wedding: Heart,
  housewarming: House,
};

/** The four parts of every event (the four steps on the events page). */
export const EVENT_PART_ICON = {
  management: ClipboardList,
  decoration: Sparkles,
  catering: UtensilsCrossed,
  photography: Camera,
} as const;

/** Every service that can appear in the navbar menus. */
export const MENU_ICON = { ...SERVICE_ICON, ...SHIFT_ICON, ...PEST_ICON, ...BUILD_ICON, ...RENT_ICON, ...EVENT_ICON };
