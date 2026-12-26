"use client";

import { useRef } from "react";
import { Sparkles } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { usePauseOffscreen } from "@/hooks/usePauseOffscreen";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import CategoryCard from "./CategoryCard";
import { useCarousel } from "./useCarousel";
import { TOTAL_SERVICES, useCategories } from "./useCategories";

/*
 * Home page → Services overview.
 * Seven category cards — Cleaning · Technical · Shifting · Pest control · Construction · Rental · Events —
 * each with a live preview of its page. Layout: a swipe carousel on phones / tablets, 2 per row on laptops,
 * 3 × 2 on wide screens, with Events as a full-width feature card at the end.
 */
export default function Services() {
  const { t, lang } = useLanguage();
  const o = t.overview;
  const sectionRef = useRef<HTMLElement>(null);
  const categories = useCategories();
  const { trackRef, active, goTo } = useCarousel<HTMLDivElement>();

  usePauseOffscreen(sectionRef); // the 7 previews + strips are CSS loops: freeze them off-screen

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".ov-reveal", {
          y: 40,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          stagger: 0.1,
          scrollTrigger: { trigger: sectionRef.current, start: "top 78%", once: true },
        });
      });
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} id="services" aria-labelledby="services-title" className="relative isolate overflow-x-clip bg-cream-50 py-16 sm:py-24 lg:py-28">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 top-0 size-[420px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.7),transparent)] lg:size-[640px]" />
        <div className="absolute -right-48 bottom-0 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.3),transparent)] lg:size-[700px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 min-[360px]:px-5 sm:px-8">
        {/* ── Heading + total ── */}
        <div key={lang} className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-3xl">
            <span className="ov-reveal inline-flex items-center gap-2 rounded-full bg-canvas px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 ring-1 ring-brand-500/10 ta:tracking-normal">
              <Sparkles aria-hidden className="size-3.5" />
              {o.eyebrow}
            </span>
            <h2
              id="services-title"
              className="ov-reveal mt-4 text-[clamp(1.9rem,8.4vw,4rem)] font-bold leading-[1.04] text-ink lg:text-[3.4rem] ta:text-[clamp(1.5rem,6.4vw,3rem)] ta:leading-[1.3] ta:lg:text-[2.6rem]"
            >
              {o.title[0]} <span className="text-sage-600">{o.title[1]}</span>
            </h2>
            <p className="ov-reveal mt-4 max-w-xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">{o.subtitle}</p>
          </div>
          <p className="ov-reveal hidden items-center gap-4 rounded-2xl bg-canvas px-5 py-4 ring-1 ring-brand-500/10 lg:flex">
            <span className="font-display text-[2.6rem] font-extrabold leading-none text-brand-500">{TOTAL_SERVICES}</span>
            <span className="text-[13px] font-semibold leading-tight text-ink-soft ta:text-[12px]">
              {o.count}
              <br />
              <span className="text-sage-600">
                {categories.length} {o.categories}
              </span>
            </span>
          </p>
        </div>

        {/* ── Cards: carousel on phones / tablets, 2 per row on laptops, 3 × 2 on wide screens ── */}
        <div
          ref={trackRef}
          role="region"
          aria-roledescription="carousel"
          aria-labelledby="services-title"
          className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none] min-[360px]:-mx-5 min-[360px]:px-5 sm:-mx-8 sm:mt-12 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-2 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0 xl:grid-cols-3 [&::-webkit-scrollbar]:hidden"
        >
          {categories.map((c, i) => (
            <CategoryCard key={c.key} category={c} index={i} countLabel={o.count} />
          ))}
        </div>

        {/* carousel dots (phones / tablets) */}
        <div className="mt-4 flex justify-center gap-1 lg:hidden">
          {categories.map((c, i) => (
            <button
              key={c.key}
              type="button"
              onClick={() => goTo(i)}
              aria-label={c.title}
              aria-current={i === active ? "true" : undefined}
              className="group grid h-6 place-items-center rounded-full px-0.5 outline-none focus-visible:ring-2 focus-visible:ring-sage-600/50"
            >
              <span
                className={cn("block h-2 rounded-full transition-all duration-300", i === active ? "w-7 bg-brand-500" : "w-2 bg-brand-500/25 group-hover:bg-brand-500/45")}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
