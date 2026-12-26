"use client";

import { useRef } from "react";
import { usePauseOffscreen } from "@/hooks/usePauseOffscreen";
import AboutCopy from "./AboutCopy";
import PortraitStage from "./PortraitStage";
import { useAboutMotion } from "./useAboutMotion";

/** About the founder: arch portrait (left / top) + story, stats and actions */
export default function About() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  useAboutMotion(sectionRef, stageRef);
  usePauseOffscreen(sectionRef); // CSS loops (arch sheen, pulse) stop while off-screen

  return (
    <section
      ref={sectionRef}
      id="about"
      aria-labelledby="about-title"
      className="relative isolate overflow-clip bg-canvas py-20 text-ink sm:py-24 lg:flex lg:min-h-[calc(100svh-88px)] lg:flex-col lg:justify-center lg:py-8"
    >
      <Backdrop />
      <div className="mx-auto grid w-full max-w-7xl items-center gap-16 px-4 min-[360px]:px-5 sm:px-8 lg:max-w-6xl lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-14">
        <PortraitStage stageRef={stageRef} />
        <AboutCopy />
      </div>
    </section>
  );
}

/** Layered architectural backdrop */
function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute -left-44 top-8 size-[540px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.82),transparent)] lg:size-[780px]" />
      <div className="absolute -right-44 bottom-0 size-[440px] rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.34),transparent)] lg:size-[640px]" />
      <div className="absolute left-1/2 top-1/2 size-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_255_255/0.55),transparent)]" />
      <div className="absolute inset-0 bg-[linear-gradient(rgb(23_61_50/0.04)_1px,transparent_1px),linear-gradient(90deg,rgb(23_61_50/0.04)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_76%)]" />
      <div className="ab-float-slow absolute right-[7%] top-[14%] hidden h-24 w-px bg-gradient-to-b from-transparent via-sage-600/35 to-transparent xl:block" />
      <div className="ab-float-slow absolute bottom-[16%] left-[4%] hidden h-20 w-px bg-gradient-to-b from-transparent via-brand-500/25 to-transparent xl:block" />
    </div>
  );
}
