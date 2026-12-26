"use client";

import { useMemo } from "react";
import { useScrubPlayer } from "@/components/services/shared/useScrubPlayer";
import type { BuildId } from "@/lib/site";
import { timeline } from "./config";

/** The build's autoplay + drag-to-build handle (each trade has its own step lengths) */
export function useBuildPlayer(work: BuildId, running: boolean) {
  const tl = useMemo(() => timeline(work), [work]);
  return useScrubPlayer(tl, running);
}
