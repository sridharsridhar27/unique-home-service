"use client";

import { memo, type ComponentType, type CSSProperties } from "react";
import { usePauseOffscreen } from "@/hooks/usePauseOffscreen";
import { serviceAnchor } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { CleaningId, SceneComponent } from "./scenes";
import { useWipe } from "./useWipe";
import WipeInfo from "./WipeInfo";
import WipeStage from "./WipeStage";

type Props = {
  id: CleaningId;
  index: number;
  Icon: ComponentType<{ className?: string }>;
  Scene: SceneComponent;
};

/*
 * One cleaning service = one "wipe card": an auto-playing before / after squeegee
 * (drag or keyboard to control it) beside the service details.
 * At 100% the card gets .is-clean → sparkles, floor glint and the "Spotless" badge.
 */
function WipeCard({ id, index, Icon, Scene }: Props) {
  const { refs, handleProps } = useWipe();
  const { panelRef, cardRef, stageRef, handleRef, percentRef } = refs;
  usePauseOffscreen(panelRef); // drips, sparkles and glints are CSS loops

  return (
    <div ref={panelRef} id={serviceAnchor(id)} className="svc-panel scroll-mt-24 px-4 py-2.5 min-[360px]:px-5 sm:px-8 sm:py-4">
      <article
        ref={cardRef}
        aria-labelledby={`${serviceAnchor(id)}-title`}
        className={cn(
          "svc-card mx-auto flex max-w-7xl flex-col gap-3 overflow-hidden rounded-[26px] bg-cream-50 p-2.5 shadow-soft ring-1 ring-brand-500/10 lg:max-w-6xl",
          "sm:rounded-[32px] sm:p-3 lg:grid lg:h-[min(520px,calc(100svh-10rem))] lg:min-h-[440px] lg:grid-cols-[1.45fr_1fr] lg:gap-7 lg:p-3",
          "short:grid short:grid-cols-[1.15fr_1fr] short:gap-4",
        )}
        style={{ "--wipe": 0 } as CSSProperties}
      >
        <WipeStage id={id} Scene={Scene} stageRef={stageRef} handleRef={handleRef} handleProps={handleProps} />
        <WipeInfo id={id} index={index} Icon={Icon} percentRef={percentRef} />
      </article>
    </div>
  );
}

export default memo(WipeCard);
