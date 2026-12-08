"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowUpRight, Sparkles, Truck } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import HouseScene from "@/components/services/HouseScene";
import MiniWipe from "@/components/services/MiniWipe";
import { SERVICE_ICON, SHIFT_ICON } from "@/components/services/icons";
import { gsap, useGSAP } from "@/lib/gsap";
import { CLEANING_PATH, SERVICE_IDS, SHIFT_IDS, SHIFT_PATH, TECH_PATH, TECH_SERVICE_IDS, serviceAnchor } from "@/lib/site";

/*
 * Home page → Services overview.
 * Two category cards. Cleaning opens its own page (/services/cleaning) with the
 * before / after squeegee cards. Technical points to the 3D tour until its page is built.
 */
export default function Services() {
  const { t, lang } = useLanguage();
  const o = t.overview;
  const m = t.menu;
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".ov-reveal", {
          y: 40,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          stagger: 0.1,
          scrollTrigger: { trigger: ref.current, start: "top 78%", once: true },
        });
      });
    },
    { scope: ref }
  );



  return (
    <section ref={ref} id="services" aria-labelledby="services-title" className="relative isolate overflow-x-clip bg-cream-50 py-16 sm:py-24 lg:py-28">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 top-0 size-[420px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.7),transparent)] lg:size-[640px]" />
        <div className="absolute -right-48 bottom-0 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.3),transparent)] lg:size-[700px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 min-[360px]:px-5 sm:px-8">
        {/* ── Heading ── */}
        <div key={lang} className="max-w-3xl">
          <span className="ov-reveal inline-flex items-center gap-2 rounded-full bg-canvas px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 ring-1 ring-brand-500/10 ta:tracking-normal">
            <Sparkles className="size-3.5" />
            {o.eyebrow}
          </span>
          <h2
            id="services-title"
            className="ov-reveal mt-4 text-[clamp(1.9rem,8.4vw,4rem)] font-bold leading-[1.04] text-ink ta:text-[clamp(1.5rem,6.4vw,3rem)] ta:leading-[1.3]"
          >
            {o.title[0]} <span className="text-sage-600">{o.title[1]}</span>
          </h2>
          <p className="ov-reveal mt-4 max-w-xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">
            {o.subtitle}
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:mt-12 lg:grid-cols-2 lg:gap-6">
          {/* ═════ Cleaning ═════ */}
          <article className="ov-reveal group relative flex flex-col overflow-hidden rounded-[28px] bg-brand-500 p-2.5 text-cream-100 shadow-glow sm:rounded-[32px] sm:p-3">
            <Link href={CLEANING_PATH} aria-label={o.cleaningCta} className="relative block overflow-hidden rounded-[22px] sm:rounded-[26px]">
              <MiniWipe id="house" Scene={HouseScene} className="h-[clamp(200px,52vw,320px)] transition-transform duration-700 group-hover:scale-[1.02]" />
              <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-brand-500/90 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-cream-100 backdrop-blur ta:tracking-normal">
                <Sparkles className="size-3.5 text-cream-300" />
                {m.featureTitle}
              </span>
            </Link>

            <div className="flex flex-1 flex-col p-3 pt-5 sm:p-5">
              <span className="font-display text-[11px] font-bold text-cream-300 uppercase tracking-[0.14em] ta:tracking-normal">
                {String(SERVICE_IDS.length).padStart(2, "0")} {o.count}
              </span>
              <h3 className="mt-1 text-[26px] leading-tight font-bold sm:text-[2rem] ta:text-xl ta:sm:text-[26px] leading-tight">{m.cleaningTitle}</h3>
              <p className="mt-2 text-[14px] leading-snug text-cream-100/75 sm:text-[15px] ta:text-[13px]">{m.cleaningDesc}</p>

              <ul className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {SERVICE_IDS.map((id) => {
                  const Icon = SERVICE_ICON[id];
                  return (
                    <li key={id}>
                      <Link
                        href={`${CLEANING_PATH}#${serviceAnchor(id)}`}
                        className="flex h-full min-h-12 items-center gap-2 rounded-xl bg-white/[0.07] px-2.5 py-2 text-[12.5px] font-semibold leading-tight ring-1 ring-white/10 transition-colors hover:bg-white/15 sm:text-[13px] ta:text-[11.5px]"
                      >
                        <Icon className="size-4 shrink-0 text-cream-300" />
                        {t.serviceNames[id]}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <div className="min-h-5 flex-1" />
              <Link
                href={CLEANING_PATH}
                className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-cream-100 whitespace-nowrap px-6 text-[14px] font-bold text-brand-500 transition-all hover:-translate-y-0.5 hover:bg-white active:scale-[0.98] sm:w-max ta:text-[13px]"
              >
                {o.cleaningCta}
                <ArrowUpRight className="size-4" />
              </Link>
            </div>
          </article>

          {/* ═════ Technical ═════ */}
          <article className="ov-reveal relative flex flex-col overflow-hidden rounded-[28px] bg-canvas p-2.5 ring-1 ring-brand-500/10 sm:rounded-[32px] sm:p-3">
            {/* 3×3 icon grid with a sweeping highlight */}
            <div className="relative grid h-[clamp(200px,52vw,320px)] grid-cols-3 gap-2 overflow-hidden rounded-[22px] bg-cream-200/60 p-3 sm:gap-3 sm:rounded-[26px] sm:p-4">
              {TECH_SERVICE_IDS.map((id, i) => {
                const Icon = SERVICE_ICON[id];
                return (
                  <div
                    key={id}
                    className="ov-tile flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-cream-50 text-brand-500 shadow-soft ring-1 ring-brand-500/5"
                    style={{ animationDelay: `${i * 0.35}s` }}
                  >
                    <Icon className="size-5 sm:size-7" />
                    <span className="hidden px-1 text-center text-[11px] font-semibold leading-tight opacity-85 sm:block ta:text-[10px]">
                      {t.serviceNames[id]}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-1 flex-col p-3 pt-5 sm:p-5">
              <span className="font-display text-[11px] font-bold text-sage-600 uppercase tracking-[0.14em] ta:tracking-normal">
                {String(TECH_SERVICE_IDS.length).padStart(2, "0")} {o.count}
              </span>
              <h3 className="mt-1 text-[26px] leading-tight font-bold text-ink sm:text-[2rem] ta:text-xl ta:sm:text-[26px] leading-tight">{m.technicalTitle}</h3>
              <p className="mt-1.5 text-[14px] leading-snug text-ink-soft sm:text-[15px] ta:text-[13px]">{m.technicalDesc}</p>

              <ul className="mt-4 flex flex-wrap gap-1.5">
                {TECH_SERVICE_IDS.map((id) => (
                  <li key={id}>
                    <Link
                      href={`${TECH_PATH}#${id}`}
                      className="block rounded-full bg-cream-50 px-3 py-1.5 text-[12.5px] font-semibold text-ink ring-1 ring-brand-500/10 transition-colors hover:bg-cream-200/60 ta:text-[11.5px]"
                    >
                      {t.serviceNames[id]}
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="min-h-5 flex-1" />
              <Link
                href={TECH_PATH}
                className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand-500 whitespace-nowrap px-6 text-[14px] font-bold text-cream-100 shadow-glow transition-all hover:-translate-y-0.5 hover:bg-brand-600 active:scale-[0.98] sm:w-max ta:text-[13px]"
              >
                {o.technicalCta}
                <ArrowUpRight className="size-4" />
              </Link>
            </div>
          </article>

          {/* ═════ Shifting (full width) ═════ */}
          <article className="ov-reveal relative grid overflow-hidden rounded-[28px] bg-brand-500 p-2.5 text-cream-100 shadow-glow sm:rounded-[32px] sm:p-3 lg:col-span-2 lg:grid-cols-[1.05fr_1fr]">
            {/* a little truck rolling along a road with boxes */}
            <Link
              href={SHIFT_PATH}
              aria-label={o.shiftingCta}
              className="relative block h-[clamp(210px,52vw,260px)] overflow-hidden rounded-[22px] bg-[radial-gradient(ellipse_at_50%_20%,#2a5f4c,#173d32_75%)] sm:rounded-[26px] lg:h-full lg:min-h-[260px]"
            >
              <div aria-hidden className="absolute inset-x-0 bottom-[22%] h-[18%] bg-[#10302a]">
                <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-[repeating-linear-gradient(90deg,rgb(245_242_233/0.55)_0_22px,transparent_22px_44px)] bg-size-[44px_100%] motion-safe:animate-[ov-road_0.9s_linear_infinite]" />
              </div>
              <div aria-hidden className="absolute inset-x-0 bottom-[40%] flex justify-center">
                <div className="relative motion-safe:animate-[ov-truck_6s_ease-in-out_infinite]">
                  <div className="flex items-end gap-1">
                    <div className="grid grid-cols-2 gap-1 rounded-lg bg-cream-100/95 p-1.5 shadow-lg">
                      {SHIFT_IDS.concat(SHIFT_IDS[2]).map((id, i) => {
                        const Icon = SHIFT_ICON[id];
                        return (
                          <span key={i} className="grid size-7 place-items-center rounded-md bg-[#caa271] text-brand-900 sm:size-9">
                            <Icon className="size-3.5 sm:size-4.5" />
                          </span>
                        );
                      })}
                    </div>
                    <div className="grid h-[52px] w-11 place-items-center rounded-lg rounded-tr-2xl bg-cream-300 text-brand-900 shadow-lg sm:h-[64px] sm:w-14">
                      <Truck className="size-5 sm:size-6" />
                    </div>
                  </div>
                  <span className="absolute -bottom-2 left-2 size-4 rounded-full bg-[#0c241d] ring-2 ring-cream-300/60" />
                  <span className="absolute -bottom-2 right-2 size-4 rounded-full bg-[#0c241d] ring-2 ring-cream-300/60" />
                </div>
              </div>
              <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-cream-100/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-cream-100 ring-1 ring-cream-100/15 backdrop-blur ta:tracking-normal">
                <Sparkles className="size-3.5 text-cream-300" />
                {o.shiftingTag}
              </span>
            </Link>

            <div className="flex flex-col p-3 pt-5 sm:p-5 lg:p-8">
              <span className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-cream-300 ta:tracking-normal">
                {String(SHIFT_IDS.length).padStart(2, "0")} {o.count}
              </span>
              <h3 className="mt-1 text-[26px] font-bold leading-tight sm:text-[2rem] ta:text-xl ta:sm:text-[26px]">{m.shiftingTitle}</h3>
              <p className="mt-2 text-[14px] leading-snug text-cream-100/75 sm:text-[15px] ta:text-[13px]">{m.shiftingDesc}</p>

              <ul className="mt-4 grid gap-1.5 sm:grid-cols-3">
                {SHIFT_IDS.map((id) => {
                  const Icon = SHIFT_ICON[id];
                  return (
                    <li key={id}>
                      <Link
                        href={`${SHIFT_PATH}#${id}`}
                        className="flex h-full min-h-12 items-center gap-2 rounded-xl bg-white/[0.07] px-2.5 py-2 text-[12.5px] font-semibold leading-tight ring-1 ring-white/10 transition-colors hover:bg-white/15 sm:text-[13px] ta:text-[11.5px]"
                      >
                        <Icon className="size-4 shrink-0 text-cream-300" />
                        {t.serviceNames[id]}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <div className="min-h-5 flex-1" />
              <Link
                href={SHIFT_PATH}
                className="flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-cream-100 px-6 text-[14px] font-bold text-brand-500 transition-all hover:-translate-y-0.5 hover:bg-white active:scale-[0.98] sm:w-max ta:text-[13px]"
              >
                {o.shiftingCta}
                <ArrowUpRight className="size-4" />
              </Link>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
