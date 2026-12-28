"use client";

import { useRef } from "react";
import ContactDock from "@/components/layout/ContactDock";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { useInView } from "@/hooks/useInView";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { gsap, useGSAP } from "@/lib/gsap";
import BookInspection from "./BookInspection";
import PestDetails from "./PestDetails";
import PestHero from "./PestHero";
import PestInfo from "./PestInfo";
import PestStage from "./PestStage";
import { usePestPlayer } from "./usePestPlayer";
import { usePestSelection } from "./usePestSelection";

/*
 * /services/pest-control — "The Inspection Lens"
 * A small 3D room plays the job by itself: inspect → detect → treat → protected.
 * The UV lens shows what the eye can't see; visitors can move it themselves.
 */
export default function PestServices() {
  const { lang } = useLanguage();
  const mainRef = useRef<HTMLElement>(null);
  const stageAreaRef = useRef<HTMLDivElement>(null);
  const phone = useMediaQuery("(max-width: 767px)");

  // the clock + 3D room run only while the stage is on screen and the tab is visible
  const visible = useInView(stageAreaRef, "0px", false);
  const player = usePestPlayer(visible);
  const { pest, stageRef, choosePest } = usePestSelection(player.seek, phone ? 150 : 110);

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".pc-reveal", { y: 34, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.15 });
      });
    },
    { scope: mainRef },
  );

  return (
    <>
      <Navbar />
      <main ref={mainRef} id="top" className="pb-24 md:pb-0">
        <PestHero />

        <div ref={stageAreaRef}>
          <PestStage pest={pest} onChoosePest={choosePest} stageRef={stageRef} player={player} visible={visible} phone={phone} />
        </div>

        {/* what's included + book an inspection */}
        <section className="bg-cream-50 pb-4 sm:pb-6">
          <div key={`${pest}-${lang}`} className="mx-auto grid max-w-6xl items-start gap-4 px-4 min-[360px]:px-5 sm:gap-6 sm:px-8 lg:grid-cols-[1fr_1.15fr]">
            <PestDetails pest={pest} />
            <BookInspection pest={pest} />
          </div>
        </section>

        <PestInfo />
      </main>
      <Footer />
      <ContactDock />
    </>
  );
}
