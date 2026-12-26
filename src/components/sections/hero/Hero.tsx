"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { HeroDetails, HeroHeadline } from "./HeroCopy";
import HeroStage from "./HeroStage";

/*
 * Layout
 *  Mobile / tablet (< 1024px)      Desktop (≥ 1024px)
 *  ┌───────────┐                   ┌───────────┬─────────┐
 *  │ top       │ badge + headline  │ top       │         │
 *  │ scene     │ 3D home           │ bottom    │  scene  │
 *  │ bottom    │ text + buttons    │           │         │
 *  └───────────┘                   └───────────┴─────────┘
 *  Phones in landscape (short screens) use the 2-column desktop layout too.
 *  The 3D scene runs the Smart Home Tour: the camera visits all 15 services.
 */
export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  // 0 → 1 as the hero scrolls away; read every frame by the 3D scene (a ref, so no re-renders)
  const progress = useRef(0);

  // Scroll-linked motion: the 3D home turns + sinks, the copy drifts up and fades
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // a fresh vars object per trigger (GSAP may write to it)
        const scrub = () => ({ trigger: sectionRef.current, start: "top top", end: "bottom top", scrub: true });
        ScrollTrigger.create({
          ...scrub(),
          onUpdate: (self) => {
            progress.current = self.progress;
          },
        });
        gsap.to(".hero-copy", { yPercent: -8, opacity: 0.25, ease: "none", scrollTrigger: scrub() });
      });
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      <Backdrop />

      <div className="mx-auto flex max-w-7xl flex-col px-4 pb-8 pt-[5.25rem] min-[360px]:px-5 sm:px-8 sm:pt-28 lg:min-h-svh lg:justify-center lg:pb-12 lg:pt-28 short:min-h-svh short:justify-center short:pb-4 short:pt-[5.25rem]">
        <div className="grid grid-cols-1 [grid-template-areas:'top'_'scene'_'bottom'] lg:grid-cols-[1.1fr_1fr] lg:gap-x-8 lg:[grid-template-areas:'top_scene'_'bottom_scene'] short:grid-cols-[1fr_1.1fr] short:gap-x-5 short:[grid-template-areas:'top_scene'_'bottom_scene']">
          <HeroHeadline />
          <HeroStage progress={progress} />
          <HeroDetails />
        </div>
      </div>
    </section>
  );
}

/** Soft sage light + fine dot texture */
function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute -right-40 top-[18%] size-[480px] rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.45),transparent)] lg:-right-24 lg:top-[4%] lg:size-[860px]" />
      <div className="absolute -left-48 -top-24 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.7),transparent)]" />
      <div className="absolute inset-0 bg-[radial-gradient(rgb(23_61_50/0.07)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_60%_40%,black,transparent_70%)]" />
    </div>
  );
}
