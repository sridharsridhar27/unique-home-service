"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLenis } from "lenis/react";
import { Check, ChevronLeft, ChevronRight, Pause, Play, Sparkles } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import ContactDock from "@/components/layout/ContactDock";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { SHIFT_ICON } from "@/components/services/icons";
import { gsap, useGSAP } from "@/lib/gsap";
import { SHIFT_IDS, type ShiftId } from "@/lib/site";
import { cn } from "@/lib/utils";
import PlanMove from "./PlanMove";
import { DURATION, MOMENT_RANGE, MOMENT_START, momentAt, progressAt } from "./photoConfig";

const PhotoFilm = dynamic(() => import("./PhotoFilm"), { ssr: false });

const isShiftId = (v: string): v is ShiftId => (SHIFT_IDS as readonly string[]).includes(v);

/* the URL hash (#home, #appliances, #goods) chooses the cargo, so menu links open the right one */
const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const readHash = () => window.location.hash.slice(1);
const serverHash = () => "";

/* phones get a tall frame (the photos are re-framed for it) */
const PHONE = "(max-width: 767px)";
const subscribePhone = (cb: () => void) => {
  const mq = window.matchMedia(PHONE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const readPhone = () => window.matchMedia(PHONE).matches;
const serverPhone = () => false;

/*
 * /services/shifting — "One move, five moments"
 * The whole move in five real photos, each a "living 3D photo" that plays by itself:
 * survey → pack → load → move → unpack. Step buttons, ‹ › and swiping jump between steps;
 * the House / Appliances / Goods switch sets what's included and the "Plan my move" form below.
 */
export default function ShiftingServices() {
  const { t, lang } = useLanguage();
  const sx = t.shift;
  const hash = useSyncExternalStore(subscribeHash, readHash, serverHash);
  const [picked, setPicked] = useState<ShiftId | null>(null);
  const cargo: ShiftId = picked ?? (isShiftId(hash) ? hash : "home");
  const item = sx.items[cargo];

  const phone = useSyncExternalStore(subscribePhone, readPhone, serverPhone);

  const ref = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const progRef = useRef({ p: 0 });
  const timeRef = useRef(0);
  const playingRef = useRef(true);
  const inViewRef = useRef(false);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const [moment, setMoment] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [active, setActive] = useState(false);
  const arrived = useRef(false);
  const lenis = useLenis();

  // autoplay clock: advances while the stage is on screen and not paused, loops at the end
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      playingRef.current = false;
      setPlaying(false);
    }
    let raf = 0;
    let last = performance.now();
    let shown = -1;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (playingRef.current && inViewRef.current && !document.hidden) {
        timeRef.current += dt;
        if (timeRef.current >= DURATION) timeRef.current = 0;
      }
      const p = progressAt(timeRef.current);
      progRef.current.p = p;
      const m = momentAt(p);
      if (m !== shown) {
        shown = m;
        setMoment(m);
      }
      bars.current.forEach((el, i) => {
        if (!el) return;
        const [lo, hi] = MOMENT_RANGE[i];
        const fill = i < m ? 1 : i > m ? 0 : Math.min(1, Math.max(0, (p - lo) / (hi - lo)));
        el.style.transform = `scaleX(${fill})`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    // only run the 3D scene (and the clock) while the stage is visible
    const el = stage.current;
    const io = new IntersectionObserver(
      ([e]) => {
        inViewRef.current = e.isIntersecting;
        setActive(e.isIntersecting);
      },
      { threshold: 0.25 }
    );
    if (el) io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  const restart = useCallback((time = 0) => {
    timeRef.current = time;
  }, []);

  // dev only: lets the local preview harness jump to an exact moment (removed from production builds)
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    (window as unknown as { __shiftSeek?: (t: number) => void }).__shiftSeek = restart;
  }, [restart]);

  const togglePlay = () => {
    playingRef.current = !playingRef.current;
    setPlaying(playingRef.current);
  };

  const jump = (i: number) => {
    restart(MOMENT_START[i]);
  };
  const step = (dir: 1 | -1) => jump((moment + dir + 5) % 5);

  // phones: swipe left / right on the animation to change step (vertical scrolling still works)
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const t0 = touch.current;
    touch.current = null;
    if (!t0) return;
    const dx = e.changedTouches[0].clientX - t0.x;
    const dy = e.changedTouches[0].clientY - t0.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
  };

  // bring the stage into view, just below the navbar
  const scrollToStage = useCallback(() => {
    const el = stage.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 96;
    if (lenis) lenis.scrollTo(top, { duration: 1.2 });
    else window.scrollTo({ top, behavior: "smooth" });
  }, [lenis]);

  // opened from /services/shifting#goods → go straight to the animation
  useEffect(() => {
    if (arrived.current || !isShiftId(readHash())) return;
    const timer = setTimeout(() => {
      arrived.current = true;
      scrollToStage();
    }, 350);
    return () => clearTimeout(timer);
  }, [scrollToStage]);

  // a menu link chosen while already on this page
  useEffect(() => {
    const onHash = () => {
      setPicked(null);
      restart();
      if (isShiftId(readHash())) scrollToStage();
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [scrollToStage, restart]);

  const choose = (next: ShiftId) => {
    if (next === cargo) return;
    setPicked(next);
    window.history.replaceState(null, "", `#${next}`);
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".sp-reveal", { y: 34, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.15 });
      });
    },
    { scope: ref }
  );

  const m = sx.moments[moment];

  return (
    <>
      <Navbar />
      <main id="top" className="pb-24 md:pb-0">
        {/* ── header ── */}
        <section ref={ref} className="relative isolate overflow-x-clip bg-cream-50 pb-10 sm:pb-14">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -left-40 -top-20 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.8),transparent)] lg:size-[680px]" />
            <div className="absolute inset-0 bg-[radial-gradient(rgb(23_61_50/0.06)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_30%_10%,black,transparent_60%)]" />
          </div>

          <div key={lang} className="mx-auto max-w-7xl px-4 pt-24 min-[360px]:px-5 sm:px-8 sm:pt-32 lg:pt-36">
            <nav aria-label="Breadcrumb" className="sp-reveal flex flex-wrap items-center gap-x-1.5 gap-y-1 whitespace-nowrap text-[13px] font-medium text-ink-soft ta:text-[12px]">
              <Link href="/" className="transition-colors hover:text-brand-500">
                {t.page.home}
              </Link>
              <ChevronRight className="size-3.5 opacity-50" />
              <span>{t.page.services}</span>
              <ChevronRight className="size-3.5 opacity-50" />
              <span className="font-semibold text-brand-500">{sx.eyebrow}</span>
            </nav>

            <span className="sp-reveal mt-6 inline-flex items-center gap-2 rounded-full bg-canvas px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 ring-1 ring-brand-500/10 ta:tracking-normal">
              <Sparkles className="size-3.5" />
              {sx.eyebrow} · {String(SHIFT_IDS.length).padStart(2, "0")}
            </span>
            <h1 className="mt-4 text-[clamp(2.1rem,9.4vw,4.75rem)] font-bold leading-[1.02] text-ink lg:text-[4rem] ta:text-[clamp(1.6rem,7vw,3.4rem)] ta:leading-[1.25] ta:lg:text-[2.9rem]">
              <span className="sp-reveal block">{sx.title[0]}</span>
              <span className="sp-reveal block text-sage-600">{sx.title[1]}</span>
            </h1>
            <p className="sp-reveal mt-4 max-w-2xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">
              {sx.subtitle}
            </p>
          </div>
        </section>

        {/* ── the stage: the move plays by itself ── */}
        <section aria-label={sx.switchLabel} className="bg-cream-50 pb-10 sm:pb-14">
          <div className="mx-auto grid max-w-7xl gap-3 px-3 min-[360px]:px-4 sm:gap-4 sm:px-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-center lg:gap-10">
            {/* cargo switch (phones / tablets: above the photo) */}
            <div className="lg:hidden">
              <CargoSwitch label={sx.switchLabel} cargo={cargo} labels={sx.items} onChoose={choose} full={phone} />
            </div>

            <div
              ref={stage}
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
              className="relative aspect-[4/5] w-full overflow-hidden rounded-[26px] bg-brand-900 shadow-[0_30px_70px_-30px_rgb(23_61_50/0.55)] ring-1 ring-brand-500/10 sm:aspect-[5/4] sm:rounded-[32px] lg:row-span-2"
            >
              <PhotoFilm progRef={progRef} tall={phone} active={active} tags={sx.tags} placed={sx.placed} />

              {/* step badge on the photo */}
              <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full bg-brand-900/70 py-1.5 pl-1.5 pr-3 text-[12px] font-bold text-cream-100 ring-1 ring-cream-100/15 backdrop-blur-md sm:left-5 sm:top-5 ta:text-[11px]">
                <span className="grid size-6 place-items-center rounded-full bg-cream-100 font-display text-[11px] font-extrabold text-brand-500">{moment + 1}</span>
                {m.title}
              </div>

              {/* play / pause */}
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? sx.pause : sx.play}
                className="absolute bottom-3 right-3 grid size-10 place-items-center rounded-full bg-white/85 text-brand-500 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md transition hover:bg-white sm:bottom-5 sm:right-5 sm:size-11"
              >
                {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
              </button>
            </div>

            {/* right column on desktop: switch, caption, steps */}
            <div className="flex flex-col gap-3 sm:gap-4 lg:gap-5">
              <div className="hidden lg:block">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-sage-600 ta:tracking-normal">{sx.switchLabel}</p>
                <CargoSwitch label={sx.switchLabel} cargo={cargo} labels={sx.items} onChoose={choose} />
              </div>

              <Caption
                n={moment}
                title={m.title}
                text={m.text}
                label={sx.momentLabel}
                anim={`${moment}-${lang}`}
                onPrev={() => step(-1)}
                onNext={() => step(1)}
                prevLabel={sx.prev}
                nextLabel={sx.next}
              />

              {/* step buttons with progress */}
              <ol className="grid grid-cols-5 gap-1 sm:gap-3 lg:grid-cols-1 lg:gap-1">
                {sx.moments.map((mo, i) => (
                  <li key={mo.title}>
                    <button
                      type="button"
                      onClick={() => jump(i)}
                      aria-current={i === moment ? "step" : undefined}
                      className={cn(
                        "flex h-full w-full flex-col gap-1.5 rounded-xl px-0.5 py-2 text-center transition-colors sm:rounded-2xl sm:px-3 sm:py-2.5 sm:text-left lg:flex-row-reverse lg:items-center lg:gap-4 lg:px-4 lg:py-3",
                        i === moment ? "bg-canvas ring-1 ring-brand-500/15" : "hover:bg-canvas/70"
                      )}
                    >
                      <span className="relative h-1 overflow-hidden rounded-full bg-brand-500/12 lg:w-20 lg:shrink-0">
                        <span
                          ref={(el) => {
                            bars.current[i] = el;
                          }}
                          className="absolute inset-0 origin-left scale-x-0 rounded-full bg-brand-500"
                        />
                      </span>
                      <span className="flex items-baseline justify-center gap-1.5 sm:justify-start lg:flex-1 lg:gap-3">
                        <span className="hidden font-display text-[12px] font-extrabold text-sage-600 sm:inline">{String(i + 1).padStart(2, "0")}</span>
                        <span className={cn("line-clamp-2 text-[11px] font-semibold leading-tight sm:text-[13.5px] lg:text-[15px] ta:text-[9px] ta:sm:text-[12.5px] ta:lg:text-[13.5px]", i === moment ? "text-ink" : "text-ink-soft")}>
                          {mo.title}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ── what's included + plan my move ── */}
        <section className="bg-cream-50 pb-16 sm:pb-24">
          <div key={`${cargo}-${lang}`} className="mx-auto grid max-w-6xl items-start gap-4 px-4 min-[360px]:px-5 sm:gap-6 sm:px-8 lg:grid-cols-[1fr_1.15fr]">
            <div className="rounded-[28px] bg-canvas p-5 ring-1 ring-brand-500/10 sm:p-7">
              <div className="flex items-center gap-2.5">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-500 text-cream-100 shadow-glow">
                  <CargoIcon id={cargo} />
                </span>
                <h2 className="text-[22px] font-bold leading-tight text-ink sm:text-[26px] ta:text-[19px] ta:sm:text-[22px]">{t.serviceNames[cargo]}</h2>
              </div>
              <p className="mt-3 text-[14px] leading-relaxed text-ink-soft sm:text-[15.5px] ta:text-[13px]">{item.tagline}</p>
              <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:tracking-normal">{sx.includedTitle}</p>
              <ul className="mt-3 grid gap-2.5">
                {item.points.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-[13.5px] font-medium leading-snug text-ink sm:text-[14.5px] ta:text-[12.5px]">
                    <span className="mt-px grid size-[18px] shrink-0 place-items-center rounded-full bg-cream-200 text-brand-500">
                      <Check className="size-3" />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <PlanMove cargo={cargo} />
          </div>
        </section>
      </main>
      <ContactDock />
    </>
  );
}

/** "02 · Pack — Packed with our own material …" (phones also get ‹ › buttons) */
function Caption({
  n,
  title,
  text,
  label,
  anim,
  onPrev,
  onNext,
  prevLabel,
  nextLabel,
}: {
  n: number;
  title: string;
  text: string;
  label: string;
  anim?: string;
  onPrev?: () => void;
  onNext?: () => void;
  prevLabel?: string;
  nextLabel?: string;
}) {
  const nav = onPrev && onNext;
  return (
    <div
      className={cn(
        "rounded-[20px] bg-white/90 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md sm:rounded-[22px] sm:p-5",
        nav ? "flex min-h-[118px] items-stretch gap-2 p-3.5 ta:min-h-[136px]" : "animate-[hero-fade-up_0.6s_ease-out_both] p-4"
      )}
    >
      <div key={anim} className={cn("min-w-0 flex-1", nav && "animate-[hero-fade-up_0.5s_ease-out_both]")}>
        <div className="flex items-center gap-3">
          <span className="font-display text-[26px] font-extrabold leading-none text-sage-600 sm:text-[28px]">{String(n + 1).padStart(2, "0")}</span>
          <div className="h-8 w-px bg-brand-500/15" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft ta:tracking-normal">
              {label} {n + 1}/5
            </p>
            <h2 className="text-lg font-bold leading-tight text-ink ta:text-base">{title}</h2>
          </div>
        </div>
        <p className="mt-2 text-[13.5px] leading-snug text-ink-soft sm:text-[14.5px] ta:text-[12.5px] ta:leading-relaxed">{text}</p>
      </div>
      {nav && (
        <div className="flex shrink-0 flex-col justify-center gap-2">
          <button type="button" onClick={onPrev} aria-label={prevLabel} className="grid size-10 place-items-center rounded-full bg-cream-50 text-brand-500 ring-1 ring-brand-500/15 active:scale-95">
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" onClick={onNext} aria-label={nextLabel} className="grid size-10 place-items-center rounded-full bg-brand-500 text-cream-100 shadow-glow active:scale-95">
            <ChevronRight className="size-5" />
          </button>
        </div>
      )}
    </div>
  );
}

/** House · Appliances · Goods */
function CargoSwitch({
  label,
  cargo,
  labels,
  onChoose,
  full,
}: {
  label: string;
  cargo: ShiftId;
  labels: Record<ShiftId, { label: string }>;
  onChoose: (id: ShiftId) => void;
  /** phones: stretch to the full width, three equal buttons */
  full?: boolean;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn("gap-1 rounded-2xl bg-white/85 p-1 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md", full ? "grid w-full grid-cols-3" : "flex")}
    >
      {SHIFT_IDS.map((id) => {
        const Icon = SHIFT_ICON[id];
        const on = id === cargo;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChoose(id)}
            className={cn(
              "flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-xl px-1.5 text-[13px] font-bold transition-all sm:h-11 sm:gap-2 sm:px-4 sm:text-sm ta:text-[11.5px] ta:max-[400px]:text-[10.5px] ta:sm:text-[13px]",
              on ? "bg-brand-500 text-cream-100 shadow-glow" : "text-ink hover:bg-cream-200/70 active:scale-[0.97]"
            )}
          >
            <Icon className="size-4 shrink-0 ta:max-[400px]:hidden" />
            <span className="truncate">{labels[id].label}</span>
          </button>
        );
      })}
    </div>
  );
}

function CargoIcon({ id }: { id: ShiftId }) {
  const Icon = SHIFT_ICON[id];
  return <Icon className="size-5" />;
}
