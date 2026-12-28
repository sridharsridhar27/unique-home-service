import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
/** "A, B, … and C" in English; Tamil lists read naturally with commas */
export function joinAreas(areas: readonly string[], lang: string) {
  if (lang !== "en" || areas.length < 2) return areas.join(", ");
  return `${areas.slice(0, -1).join(", ")} and ${areas[areas.length - 1]}`;
}
