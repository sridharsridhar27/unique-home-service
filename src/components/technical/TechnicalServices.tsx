"use client";

import { useRef } from "react";
import ContactDock from "@/components/layout/ContactDock";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { gsap, useGSAP } from "@/lib/gsap";
import { TECH } from "./config";
import ServiceBay from "./ServiceBay";
import ServiceDetails from "./ServiceDetails";
import ServicePicker from "./ServicePicker";
import TechHero from "./TechHero";
import TechInfo from "./TechInfo";
import { useTechSelection } from "./useTechSelection";

/*
 * /services/technical — "Technician X-ray"
 * Pick a service (list, swipe strip or #hash link) → the bay swaps the appliance and replays the repair story.
 * Pick a common problem → the bay highlights those parts and replays the story for it.
 */
export default function TechnicalServices() {
  const { t, lang } = useLanguage();
  const sectionRef = useRef<HTMLElement>(null);
  const { id, problem, replay, bayRef, chooseService, toggleProblem } = useTechSelection();

  const cfg = TECH[id];
  const item = t.tech.items[id];
  const focus = problem === null ? cfg.defaultFocus : cfg.problemFocus[problem];
  const diagnosis = problem === null ? item.diagnosis : item.problems[problem].diagnosis;

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".tp-reveal", { y: 34, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.15 });
      });
    },
    { scope: sectionRef },
  );

  return (
    <>
      <Navbar />
      <main id="top" className="pb-24 md:pb-0">
        <section ref={sectionRef} aria-labelledby="tech-title" className="relative isolate overflow-x-clip bg-cream-50 pb-4 sm:pb-6">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -left-40 -top-20 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.8),transparent)] lg:size-[680px]" />
            <div className="absolute inset-0 bg-[radial-gradient(rgb(23_61_50/0.06)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_30%_10%,black,transparent_60%)]" />
          </div>

          <div key={lang} className="mx-auto max-w-7xl px-4 pt-24 min-[360px]:px-5 sm:px-8 sm:pt-32 lg:pt-36">
            <TechHero />

            {/* ── workspace: service list + 3D bay + details ── */}
            <div className="tp-reveal mt-8 grid gap-4 sm:mt-12 lg:grid-cols-[260px_1fr] lg:gap-6">
              <ServicePicker active={id} onChoose={chooseService} />
              <div ref={bayRef} className="min-w-0">
                <ServiceBay id={id} focus={focus} diagnosis={diagnosis} replayKey={replay} />
                <ServiceDetails id={id} problem={problem} onToggleProblem={toggleProblem} />
              </div>
            </div>
          </div>
        </section>

        <TechInfo />
      </main>
      <Footer />
      <ContactDock />
    </>
  );
}
