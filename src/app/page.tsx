"use client";

import Navbar from "@/components/layout/Navbar";
import ContactDock from "@/components/layout/ContactDock";
import Hero from "@/components/sections/Hero";
import Services from "@/components/sections/Services";
import About from "@/components/sections/About";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { HOME_SECTIONS } from "@/lib/site";
import { cn } from "@/lib/utils";

export default function Home() {
  const { t } = useLanguage();

  return (
    <>
      <Navbar />
      <main id="top" className="pb-24 md:pb-0">
        <Hero />
        <About />
        <Services />        
        {/* placeholder until the Gallery section is built */}
        {HOME_SECTIONS.filter((id) => id !== "about").map((id, i) => (
          <section
            key={id}
            id={id}
            className={cn("grid min-h-svh place-items-center px-5", i % 2 === 1 && "bg-canvas")}
          >
            <h2 className="text-3xl font-bold md:text-5xl">{t.nav[id]}</h2>
          </section>
        ))}
      </main>
      <ContactDock />
    </>
  );
}
