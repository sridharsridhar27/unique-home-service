"use client";

import { useCallback, useRef } from "react";
import ContactDock from "@/components/layout/ContactDock";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { useLanguage } from "@/components/providers/LanguageProvider";
import IncludedCard from "@/components/services/shared/IncludedCard";
import { useHashSelection } from "@/components/services/shared/useHashSelection";
import { useScrubPlayer, type StepTimeline } from "@/components/services/shared/useScrubPlayer";
import { RENT_ICON } from "@/components/services/icons";
import { useInView } from "@/hooks/useInView";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { gsap, useGSAP } from "@/lib/gsap";
import { RENT_IDS, type RentId } from "@/lib/site";
import { DURATIONS, STARTS, TOTAL, stepAt } from "./config";
import FindPlace from "./FindPlace";
import RentHero from "./RentHero";
import RentInfo from "./RentInfo";
import RentStage from "./RentStage";

/** Your needs · Shortlist · Visit · Move in (same timing for every kind of place) */
const TIMELINE: StepTimeline = { starts: STARTS, durations: DURATIONS, total: TOTAL, stepAt };

/*
 * /services/rental — "To-Let → Moved In"
 * An evening street with a shop row, an office block and a house. The one being searched for plays the story:
 * your needs → shortlist → visit → move in. The visitor can drag the key along the track to play it themselves.
 */
export default function RentalServices() {
  const { t, lang } = useLanguage();
  const mainRef = useRef<HTMLElement>(null);
  const stageAreaRef = useRef<HTMLDivElement>(null);
  const phone = useMediaQuery("(max-width: 767px)");
  const visible = useInView(stageAreaRef, "0px", false);

  const player = useScrubPlayer(TIMELINE, visible);
  const { seek } = player;
  const restart = useCallback(() => seek(0), [seek]);
  const { selected: kind, stageRef, choose } = useHashSelection<RentId>({
    ids: RENT_IDS,
    fallback: "residential",
    onRestart: restart,
    headerOffset: phone ? 150 : 110,
  });
  const item = t.rent.items[kind];

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".rc-reveal", { y: 34, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.15 });
      });
    },
    { scope: mainRef },
  );

  return (
    <>
      <Navbar />
      <main ref={mainRef} id="top" className="pb-24 md:pb-0">
        <RentHero />

        <div ref={stageAreaRef}>
          <RentStage kind={kind} onChooseKind={choose} stageRef={stageRef} player={player} visible={visible} phone={phone} />
        </div>

        {/* what's included + find me a place */}
        <section className="bg-cream-50 pb-4 sm:pb-6">
          <div key={`${kind}-${lang}`} className="mx-auto grid max-w-6xl items-start gap-4 px-4 min-[360px]:px-5 sm:gap-6 sm:px-8 lg:grid-cols-[1fr_1.15fr]">
            <IncludedCard Icon={RENT_ICON[kind]} title={t.serviceNames[kind]} tagline={item.tagline} includedTitle={t.rent.includedTitle} points={item.points} />
            <FindPlace type={kind} />
          </div>
        </section>

        <RentInfo />
      </main>
      <Footer />
      <ContactDock />
    </>
  );
}
