"use client";

import Navbar from "@/components/layout/Navbar";
import ContactDock from "@/components/layout/ContactDock";
import Hero from "@/components/sections/Hero";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { NAV_SECTIONS } from "@/lib/site";
import { cn } from "@/lib/utils";

export default function Home() {
  const { t } = useLanguage();

  return (
    <>
      <Navbar />
      <main id="top" className="pb-24 md:pb-0">
        <Hero />

        {NAV_SECTIONS.map((id, i) => (
          <section
            key={id}
            id={id}
            className={cn("grid min-h-svh place-items-center px-5", i % 2 === 0 && "bg-cream-50")}
          >
            <h2 className="text-3xl font-bold md:text-5xl">{t.nav[id]}</h2>
          </section>
        ))}
      </main>
      <ContactDock />
    </>
  );
}
