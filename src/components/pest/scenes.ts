import type { ComponentType } from "react";
import type { PestId } from "@/lib/site";
import type { Clock, V3 } from "./config";
import Kitchen, { KITCHEN_SPOTS } from "./Kitchen";
import LivingRoom, { TERMITE_SPOTS } from "./LivingRoom";
import Bedroom, { BEDBUG_SPOTS } from "./Bedroom";
import DiningRoom, { ANT_SPOTS } from "./DiningRoom";
import Balcony, { MOSQUITO_SPOTS } from "./Balcony";
import Garden, { SNAKE_SPOTS } from "./Garden";

/** how phones frame the room (tall stage): centre x, half-width to show, height to look at */
export type PhoneFrame = { x: number; half: number; lookY: number };
/** how wider stages frame it (defaults suit the indoor rooms) */
export type DeskFrame = { half: number; lookY: number };

/** one 3D room per pest; `spots` are the hiding places the pins mark, in the order the lens visits them */
export const SCENES: Partial<Record<PestId, { Scene: ComponentType<{ clockRef: Clock }>; spots: V3[]; phone: PhoneFrame; desk?: DeskFrame }>> = {
  cockroach: { Scene: Kitchen, spots: KITCHEN_SPOTS, phone: { x: 0.75, half: 2.45, lookY: 1.75 } },
  termite: { Scene: LivingRoom, spots: TERMITE_SPOTS, phone: { x: -0.55, half: 3.1, lookY: 1.35 } },
  bedbug: { Scene: Bedroom, spots: BEDBUG_SPOTS, phone: { x: -0.35, half: 2.15, lookY: 1.2 } },
  ant: { Scene: DiningRoom, spots: ANT_SPOTS, phone: { x: 0.5, half: 2.35, lookY: 1.0 } },
  snake: { Scene: Garden, spots: SNAKE_SPOTS, phone: { x: -0.4, half: 2.4, lookY: 0.95 }, desk: { half: 3.3, lookY: 1.15 } },
  mosquito: { Scene: Balcony, spots: MOSQUITO_SPOTS, phone: { x: -0.1, half: 3.15, lookY: 1.25 } },
};
