"use client";

import { useCallback, useEffect, useRef } from "react";
import ContactDock from "@/components/layout/ContactDock";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { useHashSelection } from "@/components/services/shared/useHashSelection";
import { useInView } from "@/hooks/useInView";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { gsap, useGSAP } from "@/lib/gsap";
import { BUILD_IDS, type BuildId } from "@/lib/site";
import BuildHero from "./BuildHero";
import BuildInfo from "./BuildInfo";
import BuildStage from "./BuildStage";
import { useBuildPlayer } from "./useBuildPlayer";
import WorkDetails from "./WorkDetails";

/*
 * /services/construction — "Blueprint → Build"
 * Each trade starts as a glowing drawing on a drafting floor and is built for real, step by step,
 * the way the crew does it on site. The visitor can drag the handle to build it themselves.
 */
export default function BuildServices() {
  const { lang } = useLanguage();
  const mainRef = useRef<HTMLElement>(null);
  const stageAreaRef = useRef<HTMLDivElement>(null);
  const phone = useMediaQuery("(max-width: 767px)");
  const visible = useInView(stageAreaRef, "0px", false);

  // the selection restarts the player, and the player depends on the selection: seek through a ref
  const restartRef = useRef<() => void>(() => {});
  const restart = useCallback(() => restartRef.current(), []);
  const { selected: work, stageRef, choose } = useHashSelection<BuildId>({
    ids: BUILD_IDS,
    fallback: "masonry",
    onRestart: restart,
    headerOffset: phone ? 150 : 110,
  });
  const player = useBuildPlayer(work, visible);
  const { seek } = player;
  useEffect(() => {
    restartRef.current = () => seek(0);
  }, [seek]);

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".bc-reveal", { y: 34, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.15 });
      });
    },
    { scope: mainRef },
  );

  return (
    <>
      <Navbar />
      <main ref={mainRef} id="top" className="pb-24 md:pb-0">
        <BuildHero />

        <div ref={stageAreaRef}>
          <BuildStage work={work} onChooseWork={choose} stageRef={stageRef} player={player} visible={visible} phone={phone} />
        </div>

        {/* what's included + talk to us */}
        <section className="bg-cream-50 pb-4 sm:pb-6">
          <div key={`${work}-${lang}`} className="mx-auto grid max-w-6xl items-stretch gap-4 px-4 min-[360px]:px-5 sm:gap-6 sm:px-8 lg:grid-cols-[1.2fr_1fr]">
            <WorkDetails work={work} />
          </div>
        </section>

        <BuildInfo />
      </main>
      <Footer />
      <ContactDock />
    </>
  );
}
