"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLenis } from "lenis/react";
import { ArrowDown, ArrowUpRight, Check, Star } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import HeroTour from "@/components/sections/HeroTour";
import { TOUR, TOUR_HOLD, TOUR_INTRO, stopDuration } from "@/components/three/tour";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { GOOGLE_RATING, GOOGLE_REVIEWS_URL } from "@/lib/reviews";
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
 *  Phones in landscape (short screens) use the 2-column desktop layout too.
 *  The 3D scene runs the Smart Home Tour: the camera visits all 15 services (2s each, bathroom 3s).
 */
export default function Hero() {
  const { t, lang } = useLanguage();
  const lenis = useLenis();
  const sectionRef = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [active, setActive] = useState(true);

  // ── Smart Home Tour: -1 = intro overview, then 0…14 ──
  const [step, setStep] = useState(-1);
  const [hold, setHold] = useState(false);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    if (!active) return;
    const delay = step === -1 ? TOUR_INTRO : hold ? TOUR_HOLD : stopDuration(step);
    const id = setTimeout(() => {
      setHold(false);
      setStep((s) => (s + 1) % TOUR.length);
    }, delay);
    return () => clearTimeout(id);
  }, [step, hold, active]);

  const goTo = (index: number) => {
    const n = TOUR.length;
    setHold(true); // pause the auto-tour for a moment after a tap
    setStep(((index % n) + n) % n);
  };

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

      <div className="mx-auto flex max-w-7xl flex-col px-4 pb-8 pt-[5.25rem] min-[360px]:px-5 sm:px-8 sm:pt-28 lg:min-h-svh lg:justify-center lg:pb-12 lg:pt-28 short:min-h-svh short:justify-center short:pb-4 short:pt-[4.5rem]">
        <div className="grid grid-cols-1 [grid-template-areas:'top'_'scene'_'bottom'] lg:grid-cols-[1.1fr_1fr] lg:gap-x-8 lg:[grid-template-areas:'top_scene'_'bottom_scene'] short:grid-cols-[1fr_1.1fr] short:gap-x-5 short:[grid-template-areas:'top_scene'_'bottom_scene']">
          {/* ── Top: badge + headline ── */}
          <div className="hero-copy relative z-10 [grid-area:top] lg:self-end short:self-end">
            <div key={lang}>
              {/* rating badge → opens the business's reviews on Google */}
              <a
                href={GOOGLE_REVIEWS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hero-fade group inline-flex items-center gap-2 rounded-full bg-cream-50/80 py-1 pl-1 pr-3 text-[12.5px] font-semibold text-ink shadow-soft ring-1 ring-brand-500/10 backdrop-blur transition-[box-shadow,background-color] hover:bg-white hover:ring-brand-500/25 sm:text-[13px]"
                style={d(250)}
              >
                <span className="flex items-center gap-1 rounded-full bg-brand-500 px-2 py-1 leading-none text-cream-100">
                  <Star className="size-3.5 fill-cream-300 text-cream-300" />
                  {GOOGLE_RATING.score}
                </span>
                {t.hero.badge}
                <ArrowUpRight className="size-3.5 text-sage-600 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>

              <h1
                id="hero-title"
                className={cn(
                  "mt-4 font-bold tracking-tight text-ink sm:mt-5",
                  "text-[clamp(1.6rem,7.8vw,3.5rem)] leading-[1.06]",
                  "lg:text-[clamp(2.6rem,4.5vw,4.25rem)] lg:leading-[1.04]",
                  "ta:text-[clamp(1.35rem,6.2vw,2.8rem)] ta:leading-[1.3] lg:ta:text-[clamp(2.1rem,3.6vw,3.4rem)]",
                  "short:mt-3 short:text-[clamp(1.4rem,3.8vw,2.3rem)] short:ta:text-[clamp(1.15rem,3vw,1.9rem)]"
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
            className="hero-scene relative -mx-4 my-1 h-[clamp(300px,46svh,460px)] [grid-area:scene] min-[360px]:-mx-5 sm:mx-0 sm:h-[clamp(380px,48svh,520px)] lg:my-0 lg:h-[min(640px,72svh)] lg:self-center short:mx-0 short:my-0 short:h-[78svh] short:min-h-[260px] short:self-center"
            style={d(150)}
            onTouchStart={(e) => {
              touchX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              touchX.current = null;
              if (Math.abs(dx) > 45) goTo(step + (dx < 0 ? 1 : -1)); // swipe left = next
            }}
          >
            <HeroScene progress={progress} active={active} stopId={step >= 0 ? TOUR[step].id : null} />
            {/* Smart Home Tour controls: category switch, featured service, arrows, dots */}
            <HeroTour step={step} hold={hold} onGo={goTo} />
          </div>

          {/* ── Bottom: description + buttons + trust ── */}
          <div className="hero-copy relative z-10 [grid-area:bottom] lg:self-start short:self-start">
            <div key={lang}>
              <p
                className="hero-fade max-w-xl text-[14px] leading-relaxed text-ink-soft min-[360px]:text-[14.5px] sm:text-base lg:mt-5 lg:text-lg ta:text-[13px] ta:sm:text-[15px] short:mt-2 short:line-clamp-3 short:text-[13px]"
                style={d(760)}
              >
                {t.hero.subtitle}
              </p>

              <div
                className="hero-fade mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3 lg:mt-7 short:mt-3"
                style={d(900)}
              >
                <a
                  href={whatsappLink(t.info.whatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-12 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-brand-500 px-2 text-[12px] font-bold min-[360px]:text-[13px] text-cream-100 shadow-glow transition-all hover:-translate-y-0.5 hover:bg-brand-600 active:scale-[0.98] sm:h-13 sm:px-6 sm:text-base ta:text-[12.5px] ta:sm:text-sm"
                >
                  <FaWhatsapp className="size-4 shrink-0 text-whatsapp sm:size-5" />
                  {t.hero.ctaPrimary}
                </a>
                <a
                  href="#services"
                  onClick={goToServices}
                  className="group flex h-12 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-cream-50/70 px-2 text-[12px] font-bold min-[360px]:text-[13px] text-ink ring-1 ring-brand-500/15 backdrop-blur transition-all hover:-translate-y-0.5 hover:bg-cream-50 active:scale-[0.98] sm:h-13 sm:px-6 sm:text-base ta:text-[12.5px] ta:sm:text-sm"
                >
                  {t.hero.ctaSecondary}
                  <ArrowDown className="size-4 shrink-0 transition-transform group-hover:translate-y-0.5" />
                </a>
              </div>

              <ul
                className="hero-fade mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[12px] font-medium text-ink-soft min-[360px]:text-[12.5px] sm:text-sm lg:mt-6 short:hidden"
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
