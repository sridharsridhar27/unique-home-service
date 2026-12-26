"use client";

import { useHashSelection } from "@/components/services/shared/useHashSelection";
import { PEST_IDS, type PestId } from "@/lib/site";

/** Which pest's scene is shown (#cockroach …), restarting the job on change */
export function usePestSelection(onRestart: () => void, headerOffset: number) {
  const { selected, stageRef, choose } = useHashSelection<PestId>({ ids: PEST_IDS, fallback: "cockroach", onRestart, headerOffset });
  return { pest: selected, stageRef, choosePest: choose };
}
