"use client";

import { useRef } from "react";
import ContactDock from "@/components/layout/ContactDock";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { SERVICE_ICON } from "@/components/services/icons";
import { gsap, useGSAP } from "@/lib/gsap";
import { SERVICE_IDS } from "@/lib/site";
import CleaningHero from "./CleaningHero";
import CleaningInfo from "./CleaningInfo";
import PageCta from "./PageCta";
import { SCENES, type CleaningId } from "./scenes";
import WipeCard from "./WipeCard";

/*
 * /services/cleaning — every cleaning service as a before / after squeegee card.
 */
export default function CleaningServices() {
  const mainRef = useRef<HTMLElement>(null);

  // page intro: breadcrumb, title and chips rise in once
  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".cp-reveal", { y: 34, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.15 });
      });
    },
    { scope: mainRef },
  );

  return (
    <>
      <Navbar />
      <main ref={mainRef} id="top" className="pb-24 md:pb-0">
        <CleaningHero />

        <div className="bg-cream-50">
          {(SERVICE_IDS as readonly CleaningId[]).map((id, i) => (
            <WipeCard key={id} id={id} index={i} Icon={SERVICE_ICON[id]} Scene={SCENES[id]} />
          ))}
        </div>

        <CleaningInfo />
        <PageCta />
      </main>
      <Footer />
      <ContactDock />
    </>
  );
}
