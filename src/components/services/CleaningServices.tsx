"use client";

import Link from "next/link";
import { useRef, type ComponentType } from "react";
import { ArrowLeft, ChevronRight, Sparkles } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import Navbar from "@/components/layout/Navbar";
import ContactDock from "@/components/layout/ContactDock";
import Footer from "@/components/layout/Footer";
import { useLanguage } from "@/components/providers/LanguageProvider";
import BathroomScene from "@/components/services/BathroomScene";
import GlassRoofScene from "@/components/services/GlassRoofScene";
import HouseScene from "@/components/services/HouseScene";
import PhotoScene from "@/components/services/PhotoScene";
import WipeCard, { type CleaningId } from "@/components/services/WipeCard";
import { SERVICE_ICON } from "@/components/services/icons";
import { gsap, useGSAP } from "@/lib/gsap";
import { SERVICE_IDS, serviceAnchor, whatsappLink } from "@/lib/site";

/* Finished services — each new one is added here as it is completed */
const SCENES: Partial<Record<CleaningId, ComponentType<{ dirty?: boolean }>>> = {
  house: HouseScene,
  bathroom: BathroomScene,
  garden: PhotoScene,
  waterTank: PhotoScene,
  sump: PhotoScene,
  septic: PhotoScene,
  glassRoof: GlassRoofScene,
};

/*
 * /services/cleaning — every cleaning service as a before / after squeegee card.
 */
export default function CleaningServices() {
  const { t, lang } = useLanguage();
  const s = t.services;
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".cp-reveal", { y: 34, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.15 });
      });
    },
    { scope: ref }
  );

  const ready = SERVICE_IDS.filter((id) => SCENES[id as CleaningId]) as CleaningId[];

  return (
    <>
      <Navbar />
      <main id="top" className="pb-24 md:pb-0">
        <section ref={ref} className="relative isolate overflow-x-clip bg-cream-50 pb-4 sm:pb-8">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -left-40 -top-20 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.8),transparent)] lg:size-[680px]" />
            <div className="absolute -right-48 top-[20%] size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.35),transparent)] lg:size-[720px]" />
            <div className="absolute inset-0 bg-[radial-gradient(rgb(23_61_50/0.06)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_30%_20%,black,transparent_70%)]" />
          </div>

          <div key={lang} className="mx-auto max-w-7xl px-4 pt-24 min-[360px]:px-5 sm:px-8 sm:pt-32 lg:pt-36">
            {/* breadcrumb */}
            <nav aria-label="Breadcrumb" className="cp-reveal flex flex-wrap items-center gap-x-1.5 gap-y-1 whitespace-nowrap text-[13px] font-medium text-ink-soft ta:text-[12px]">
              <Link href="/" className="transition-colors hover:text-brand-500">
                {t.page.home}
              </Link>
              <ChevronRight className="size-3.5 opacity-50" />
              <span>{t.page.services}</span>
              <ChevronRight className="size-3.5 opacity-50" />
              <span className="font-semibold text-brand-500">{t.menu.cleaningTitle}</span>
            </nav>

            <span className="cp-reveal mt-6 inline-flex items-center gap-2 rounded-full bg-canvas px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 ring-1 ring-brand-500/10 ta:tracking-normal">
              <Sparkles className="size-3.5" />
              {s.eyebrow} · {String(SERVICE_IDS.length).padStart(2, "0")}
            </span>
            <h1 className="mt-4 font-bold text-ink text-[clamp(2.2rem,10vw,5rem)] leading-[1] ta:text-[clamp(1.7rem,7.6vw,3.6rem)] ta:leading-[1.25]">
              <span className="cp-reveal block">{s.title[0]}</span>
              <span className="cp-reveal block text-sage-600">{s.title[1]}</span>
            </h1>
            <p className="cp-reveal mt-4 max-w-xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">
              {s.subtitle}
            </p>

            {/* jump to a service */}
            <ul className="cp-reveal -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] min-[360px]:-mx-5 min-[360px]:px-5 sm:mx-0 sm:flex-wrap sm:px-0">
              {SERVICE_IDS.map((id, i) => {
                const Icon = SERVICE_ICON[id];
                const done = ready.includes(id as CleaningId);
                return (
                  <li key={id} className="shrink-0">
                    <a
                      href={`#${serviceAnchor(id)}`}
                      aria-disabled={!done}
                      className={
                        done
                          ? "flex h-10 items-center gap-2 rounded-full bg-brand-500 pl-1.5 pr-4 text-[13px] font-semibold text-cream-100 shadow-glow transition-transform hover:-translate-y-0.5 ta:text-[12px]"
                          : "pointer-events-none flex h-10 items-center gap-2 rounded-full bg-canvas pl-1.5 pr-4 text-[13px] font-semibold text-ink/45 ring-1 ring-brand-500/10 ta:text-[12px]"
                      }
                    >
                      <span className={done ? "grid size-7 place-items-center rounded-full bg-cream-300/25" : "grid size-7 place-items-center rounded-full bg-cream-200/60"}>
                        <Icon className="size-3.5" />
                      </span>
                      <span className="font-display text-[11px] opacity-60">{String(i + 1).padStart(2, "0")}</span>
                      {t.serviceNames[id]}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <div className="bg-cream-50">
          {ready.map((id) => (
            <WipeCard key={id} id={id} index={SERVICE_IDS.indexOf(id)} Icon={SERVICE_ICON[id]} Scene={SCENES[id]!} />
          ))}
        </div>

        {/* closing call to action */}
        <section className="bg-cream-50 px-4 pb-16 pt-6 min-[360px]:px-5 sm:px-8 sm:pb-24">
          <div className="relative mx-auto flex max-w-7xl flex-col items-start gap-5 overflow-hidden rounded-[28px] bg-brand-500 p-6 text-cream-100 shadow-glow sm:rounded-[36px] sm:p-10 lg:flex-row lg:items-center lg:justify-between lg:p-14">
            <div aria-hidden className="absolute -right-24 -top-24 size-72 rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.35),transparent)]" />
            <div className="relative">
              <h2 className="text-[clamp(1.6rem,6vw,2.75rem)] font-bold leading-tight ta:text-[clamp(1.3rem,4.6vw,2.1rem)]">{t.page.ctaTitle}</h2>
              <p className="mt-2 max-w-lg text-[14.5px] text-cream-100/75 sm:text-base ta:text-[13.5px]">{t.page.ctaText}</p>
            </div>
            <div className="relative flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:gap-3">
              <a
                href={whatsappLink(t.info.whatsappMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-cream-100 px-6 text-[14px] font-bold text-brand-500 transition-all hover:-translate-y-0.5 hover:bg-white ta:text-[13px]"
              >
                <FaWhatsapp className="size-5 text-whatsapp" />
                {t.hero.ctaPrimary}
              </a>
              <Link
                href="/"
                className="flex h-12 items-center justify-center gap-2 rounded-2xl px-6 text-[14px] font-bold text-cream-100 ring-1 ring-cream-100/25 transition-colors hover:bg-white/10 ta:text-[13px]"
              >
                <ArrowLeft className="size-4" />
                {t.page.back}
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <ContactDock />
    </>
  );
}
