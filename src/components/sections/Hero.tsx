"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLenis } from "lenis/react";
import { ArrowDown, Check, Star } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import HeroServiceChips from "@/components/sections/HeroServiceChips";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";

// 3D loads only in the browser, after the page is interactive
const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });

/** animation delay helper (ms) */
const d = (ms: number) => ({ "--d": ms }) as CSSProperties;

/*
 * Layout
 *  Mobile / tablet (< 1024px)      Desktop (≥ 1024px)
 *  ┌───────────┐                   ┌───────────┬─────────┐
 *  │ top       │ badge + headline  │ top       │         │
 *  │ scene     │ 3D home           │ bottom    │  scene  │
 *  │ bottom    │ text + buttons    │           │         │
 *  └───────────┘                   └───────────┴─────────┘
 *  The 3D scene carries 3 service chips that swap every 3 seconds (all 6 in turn).
 */
export default function Hero() {
  const { t, lang } = useLanguage();
  const lenis = useLenis();
  const sectionRef = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [active, setActive] = useState(true);

  // Pause the 3D render loop while the hero is off-screen (saves battery on phones)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), {
      rootMargin: "120px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Scroll-linked motion: the 3D home turns + sinks, the copy drifts up and fades
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
          onUpdate: (self) => {
            progress.current = self.progress;
          },
        });
        gsap.to(".hero-copy", {
          yPercent: -8,
          opacity: 0.25,
          ease: "none",
          scrollTrigger: { trigger: sectionRef.current, start: "top top", end: "bottom top", scrub: true },
        });
      });
    },
    { scope: sectionRef }
  );

  const goToServices = (e: React.MouseEvent) => {
    e.preventDefault();
    if (lenis) lenis.scrollTo("#services", { offset: -88, duration: 1.2 });
    else document.getElementById("services")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section ref={sectionRef} aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      {/* ── Backdrop: soft sage light + fine dot texture ── */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-40 top-[18%] size-[480px] rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.45),transparent)] lg:-right-24 lg:top-[4%] lg:size-[860px]" />
        <div className="absolute -left-48 -top-24 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.7),transparent)]" />
        <div className="absolute inset-0 bg-[radial-gradient(rgb(23_61_50/0.07)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_60%_40%,black,transparent_70%)]" />
      </div>

      <div className="mx-auto flex max-w-7xl flex-col px-5 pb-8 pt-[5.5rem] sm:px-8 sm:pt-28 lg:min-h-svh lg:justify-center lg:pb-12 lg:pt-28">
        <div className="grid grid-cols-1 [grid-template-areas:'top'_'scene'_'bottom'] lg:grid-cols-[1.1fr_1fr] lg:gap-x-8 lg:[grid-template-areas:'top_scene'_'bottom_scene']">
          {/* ── Top: badge + headline ── */}
          <div className="hero-copy relative z-10 [grid-area:top] lg:self-end">
            <div key={lang}>
              <div
                className="hero-fade inline-flex items-center gap-2 rounded-full bg-cream-50/80 py-1 pl-1 pr-3.5 text-[12.5px] font-semibold text-ink shadow-soft ring-1 ring-brand-500/10 backdrop-blur sm:text-[13px]"
                style={d(250)}
              >
                <span className="flex items-center gap-1 rounded-full bg-brand-500 px-2 py-1 leading-none text-cream-100">
                  <Star className="size-3.5 fill-cream-300 text-cream-300" />
                  4.8
                </span>
                {t.hero.badge}
              </div>

              <h1
                id="hero-title"
                className={cn(
                  "mt-4 font-bold tracking-tight text-ink sm:mt-5",
                  "text-[clamp(1.95rem,8.6vw,3.5rem)] leading-[1.06]",
                  "lg:text-[clamp(2.6rem,4.5vw,4.25rem)] lg:leading-[1.04]",
                  "ta:text-[clamp(1.6rem,7vw,2.9rem)] ta:leading-[1.3] lg:ta:text-[clamp(2.1rem,3.6vw,3.4rem)]"
                )}
              >
                {t.hero.title.map((line, i) => (
                  <span key={i} className="hero-line">
                    <span className={cn(i === 1 && "text-sage-600")} style={d(380 + i * 110)}>
                      {line}
                    </span>
                  </span>
                ))}
              </h1>
            </div>
          </div>

          {/* ── 3D scene ── */}
          <div
            className="hero-scene relative -mx-5 my-1 h-[clamp(220px,34svh,380px)] [grid-area:scene] sm:mx-0 sm:h-[clamp(300px,40svh,440px)] lg:my-0 lg:h-[min(620px,70svh)] lg:self-center"
            style={d(150)}
          >
            <HeroScene progress={progress} active={active} />
            {/* 3 of the 6 services at a time, swapping every 3 seconds */}
            <HeroServiceChips active={active} />
          </div>

          {/* ── Bottom: description + buttons + trust ── */}
          <div className="hero-copy relative z-10 [grid-area:bottom] lg:self-start">
            <div key={lang}>
              <p
                className="hero-fade max-w-xl text-[14.5px] leading-relaxed text-ink-soft sm:text-base lg:mt-5 lg:text-lg ta:text-[13.5px] ta:sm:text-[15px]"
                style={d(760)}
              >
                {t.hero.subtitle}
              </p>

              <div
                className="hero-fade mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3 lg:mt-7"
                style={d(900)}
              >
                <a
                  href={whatsappLink(t.info.whatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-12 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-brand-500 px-2 text-[13px] font-bold text-cream-100 shadow-glow transition-all hover:-translate-y-0.5 hover:bg-brand-600 active:scale-[0.98] sm:h-13 sm:px-6 sm:text-base ta:text-[12.5px] ta:sm:text-sm"
                >
                  <FaWhatsapp className="size-4 shrink-0 text-whatsapp sm:size-5" />
                  {t.hero.ctaPrimary}
                </a>
                <a
                  href="#services"
                  onClick={goToServices}
                  className="group flex h-12 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-cream-50/70 px-2 text-[13px] font-bold text-ink ring-1 ring-brand-500/15 backdrop-blur transition-all hover:-translate-y-0.5 hover:bg-cream-50 active:scale-[0.98] sm:h-13 sm:px-6 sm:text-base ta:text-[12.5px] ta:sm:text-sm"
                >
                  {t.hero.ctaSecondary}
                  <ArrowDown className="size-4 shrink-0 transition-transform group-hover:translate-y-0.5" />
                </a>
              </div>

              <ul
                className="hero-fade mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[12.5px] font-medium text-ink-soft sm:text-sm lg:mt-6"
                style={d(1040)}
              >
                {t.hero.trust.map((item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <span className="flex size-4.5 items-center justify-center rounded-full bg-brand-400/45">
                      <Check className="size-3 text-brand-500" strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
