"use client";

import { useCallback, useRef } from "react";
import { PartyPopper } from "lucide-react";
import ContactDock from "@/components/layout/ContactDock";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { useLanguage } from "@/components/providers/LanguageProvider";
import BookCard from "@/components/services/shared/BookCard";
import IncludedCard from "@/components/services/shared/IncludedCard";
import { useHashSelection } from "@/components/services/shared/useHashSelection";
import { useScrubPlayer, type StepTimeline } from "@/components/services/shared/useScrubPlayer";
import { EVENT_ICON } from "@/components/services/icons";
import { useInView } from "@/hooks/useInView";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { gsap, useGSAP } from "@/lib/gsap";
import { EVENT_IDS, type EventId } from "@/lib/site";
import { DURATIONS, STARTS, TOTAL, stepAt } from "./config";
import EventHero from "./EventHero";
import EventInfo from "./EventInfo";
import EventParts from "./EventParts";
import EventStage from "./EventStage";

/** Plan · Decorate · Serve · Capture (same timing for every occasion) */
const TIMELINE: StepTimeline = { starts: STARTS, durations: DURATIONS, total: TOTAL, stepAt };

/*
 * /services/events — "Empty Hall → Celebration"
 * One function hall is planned, decorated, served and captured — the four steps are our four event services
 * (event management · decoration · catering · photography & video). The occasion switch changes the décor.
 */
export default function EventServices() {
  const { t, lang } = useLanguage();
  const ex = t.event;
  const mainRef = useRef<HTMLElement>(null);
  const stageAreaRef = useRef<HTMLDivElement>(null);
  const phone = useMediaQuery("(max-width: 767px)");
  const visible = useInView(stageAreaRef, "0px", false);

  const player = useScrubPlayer(TIMELINE, visible);
  const { seek, jump, step } = player;
  const restart = useCallback(() => seek(0), [seek]);
  const { selected: occasion, stageRef, choose, scrollToStage } = useHashSelection<EventId>({
    ids: EVENT_IDS,
    fallback: "birthday",
    onRestart: restart,
    headerOffset: phone ? 150 : 110,
  });
  const item = ex.items[occasion];

  // a service card below plays its step and brings the stage into view
  const showPart = useCallback(
    (i: number) => {
      jump(i);
      scrollToStage();
    },
    [jump, scrollToStage],
  );

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".ev-reveal", { y: 34, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.15 });
      });
    },
    { scope: mainRef },
  );

  return (
    <>
      <Navbar />
      <main ref={mainRef} id="top" className="pb-24 md:pb-0">
        <EventHero />

        <div ref={stageAreaRef}>
          <EventStage occasion={occasion} onChooseOccasion={choose} stageRef={stageRef} player={player} visible={visible} phone={phone} />
        </div>

        {/* what we handle + plan on WhatsApp */}
        <section className="bg-cream-50 pb-10 sm:pb-14">
          <div key={`${occasion}-${lang}`} className="mx-auto grid max-w-6xl items-stretch gap-4 px-4 min-[360px]:px-5 sm:gap-6 sm:px-8 lg:grid-cols-[1.2fr_1fr]">
            <IncludedCard Icon={EVENT_ICON[occasion]} title={t.serviceNames[occasion]} tagline={item.tagline} includedTitle={ex.includedTitle} points={item.points} />
            <BookCard
              Icon={PartyPopper}
              text={ex.bookText}
              bookLabel={ex.book}
              message={item.message}
              decor={
                <>
                  <div aria-hidden className="absolute -right-16 -top-16 -z-10 size-56 rounded-full bg-[radial-gradient(closest-side,rgb(231_184_74/0.32),transparent)]" />
                  <div aria-hidden className="absolute -bottom-20 -left-10 -z-10 size-56 rounded-full bg-[radial-gradient(closest-side,rgb(239_159_176/0.2),transparent)]" />
                </>
              }
            />
          </div>
        </section>

        <EventParts current={step} onPick={showPart} />

        <EventInfo />
      </main>
      <Footer />
      <ContactDock />
    </>
  );
}
