"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import StepButtons from "@/components/services/shared/StepButtons";

type Props = {
  moment: number;
  onJump: (i: number) => void;
  barRef: (i: number) => (el: HTMLSpanElement | null) => void;
};

/** The five moments as buttons with a progress bar each */
export default function MomentSteps({ moment, onJump, barRef }: Props) {
  const { t } = useLanguage();
  return (
    <StepButtons
      titles={t.shift.moments.map((m) => m.title)}
      current={moment}
      onJump={onJump}
      barRef={barRef}
      className="mt-3 grid-cols-5 gap-1 sm:mt-4 sm:gap-3"
      labelClassName="text-[11px] sm:text-[13.5px] ta:text-[9px] ta:sm:text-[12.5px]"
    />
  );
}
