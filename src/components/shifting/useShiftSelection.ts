"use client";

import { useHashSelection } from "@/components/services/shared/useHashSelection";
import { SHIFT_IDS, type ShiftId } from "@/lib/site";

/** What is being moved (#home / #appliances / #goods), restarting the move on change */
export function useShiftSelection(onRestart: () => void) {
  const { selected, stageRef, choose } = useHashSelection<ShiftId>({ ids: SHIFT_IDS, fallback: "home", onRestart, headerOffset: 96 });
  return { cargo: selected, stageRef, chooseCargo: choose };
}
