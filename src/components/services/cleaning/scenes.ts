import type { ComponentType } from "react";
import type { useLanguage } from "@/components/providers/LanguageProvider";
import BathroomScene from "@/components/services/BathroomScene";
import GlassRoofScene from "@/components/services/GlassRoofScene";
import HouseScene from "@/components/services/HouseScene";
import PhotoScene from "@/components/services/PhotoScene";

/** Every cleaning service id (the keys of the `services.items` content) */
export type CleaningId = keyof ReturnType<typeof useLanguage>["t"]["services"]["items"];

export type SceneComponent = ComponentType<{ dirty?: boolean }>;

/**
 * Illustration drawn under each service's before / after photos.
 * Services that rely on real photos only use the plain PhotoScene gradient.
 */
export const SCENES: Record<CleaningId, SceneComponent> = {
  house: HouseScene,
  bathroom: BathroomScene,
  garden: PhotoScene,
  waterTank: PhotoScene,
  sump: PhotoScene,
  septic: PhotoScene,
  glassRoof: GlassRoofScene,
};
