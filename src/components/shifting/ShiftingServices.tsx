"use client";

import { useRef } from "react";
import ContactDock from "@/components/layout/ContactDock";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { useInView } from "@/hooks/useInView";
import { gsap, useGSAP } from "@/lib/gsap";
import CargoDetails from "./CargoDetails";
import MoveStage from "./MoveStage";
import PlanMove from "./PlanMove";
import ShiftHero from "./ShiftHero";
import ShiftInfo from "./ShiftInfo";
import { useMovePlayer } from "./useMovePlayer";
import { useShiftSelection } from "./useShiftSelection";

/*
 * /services/shifting — "One move, five moments"
 * A miniature 3D world plays the whole move by itself: survey → pack → load → move → unpack.
 * Step buttons jump to a moment; the House / Appliances / Goods switch changes what is moved.
 */
export default function ShiftingServices() {
  const { lang } = useLanguage();
  const mainRef = useRef<HTMLElement>(null);
  const stageInViewRef = useRef<HTMLDivElement>(null);

  // the clock + 3D scene run only while the stage is on screen and the tab is visible
  const visible = useInView(stageInViewRef, "0px", false);
  const player = useMovePlayer(visible);
  const { cargo, stageRef, chooseCargo } = useShiftSelection(player.seek);

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".sp-reveal", { y: 34, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.15 });
      });
    },
    { scope: mainRef },
  );

  return (
    <>
      <Navbar />
      <main ref={mainRef} id="top" className="pb-24 md:pb-0">
        <ShiftHero />

        <div ref={stageInViewRef}>
          <MoveStage cargo={cargo} onChooseCargo={chooseCargo} stageRef={stageRef} player={player} visible={visible} />
        </div>

        {/* what's included + plan my move */}
        <section className="bg-cream-50 pb-4 sm:pb-6">
          <div key={`${cargo}-${lang}`} className="mx-auto grid max-w-6xl items-start gap-4 px-4 min-[360px]:px-5 sm:gap-6 sm:px-8 lg:grid-cols-[1fr_1.15fr]">
            <CargoDetails cargo={cargo} />
            <PlanMove cargo={cargo} />
          </div>
        </section>

        <ShiftInfo />
      </main>
      <Footer />
      <ContactDock />
    </>
  );
}
