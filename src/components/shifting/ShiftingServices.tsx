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
import { DURATION, MOMENT_RANGE, MOMENT_START, TALL, WIDE, momentAt, progressAt } from "./config";

const MoveCanvas = dynamic(() => import("./MoveCanvas"), { ssr: false });

const isShiftId = (v: string): v is ShiftId => (SHIFT_IDS as readonly string[]).includes(v);

/* the URL hash (#home, #appliances, #goods) chooses the cargo, so menu links open the right one */
const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const readHash = () => window.location.hash.slice(1);
const serverHash = () => "";

/* phones get the tall (top-to-bottom) layout of the world */
const PHONE = "(max-width: 767px)";
const subscribePhone = (cb: () => void) => {
  const mq = window.matchMedia(PHONE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const readPhone = () => window.matchMedia(PHONE).matches;
const serverPhone = () => false;

/*
- /services/shifting — "One move, five moments"
- A miniature 3D world that plays the whole move by itself: survey → pack → load → move → unpack.
- Step buttons jump to a moment; the House / Appliances / Goods switch changes what is being moved.
 */
export default function ShiftingServices() {
  const { t, lang } = useLanguage();
  const sx = t.shift;
  const hash = useSyncExternalStore(subscribeHash, readHash, serverHash);
  const [picked, setPicked] = useState<ShiftId | null>(null);
  const cargo: ShiftId = picked ?? (isShiftId(hash) ? hash : "home");
  const item = sx.items[cargo];

  const phone = useSyncExternalStore(subscribePhone, readPhone, serverPhone);
  const layout = phone ? TALL : WIDE;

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

  const jump = useCallback(
    (i: number) => {
      restart(MOMENT_START[i]);
    },
    [restart]
  );
  const step = useCallback((dir: 1 | -1) => jump((moment + dir + 5) % 5), [jump, moment]);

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
    restart();
    window.history.replaceState(null, "", `#${next}`);
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".sp-reveal", { y: 30, opacity: 0, duration: 0.95, ease: "power3.out", stagger: 0.08, delay: 0.12 });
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
            <div className="absolute -left-40 -top-24 size-[480px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.75),transparent)] blur-xl lg:size-[720px]" />
            <div className="absolute right-[-12%] top-12 size-[360px] rounded-full bg-[radial-gradient(closest-side,rgb(232_215_180/0.45),transparent)] blur-2xl lg:size-[520px]" />
            <div className="absolute inset-0 bg-[radial-gradient(rgb(23_61_50/0.055)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_35%_12%,black,transparent_65%)]" />
          </div>

          <div key={lang} className="mx-auto max-w-7xl px-4 pt-24 min-[360px]:px-5 sm:px-8 sm:pt-32 lg:pt-36">
            <nav
              aria-label="Breadcrumb"
              className="sp-reveal flex flex-wrap items-center gap-x-1.5 gap-y-1 whitespace-nowrap text-[13px] font-medium text-ink-soft ta:text-[12px]"
            >
              <Link href="/" className="transition-colors hover:text-brand-500">
                {t.page.home}
              </Link>
              <ChevronRight className="size-3.5 opacity-45" />
              <span>{t.page.services}</span>
              <ChevronRight className="size-3.5 opacity-45" />
              <span className="font-semibold text-brand-500">{sx.eyebrow}</span>
            </nav>

            <span className="sp-reveal mt-6 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/80 px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 shadow-[0_4px_14px_-4px_rgba(23,61,50,0.08)] ring-1 ring-brand-500/10 backdrop-blur-md ta:tracking-normal">
              <Sparkles className="size-3.5 text-brand-500" />
              {sx.eyebrow} · {String(SHIFT_IDS.length).padStart(2, "0")}
            </span>

            <h1 className="mt-4 text-[clamp(2.1rem,9.4vw,4.75rem)] font-bold leading-[1.02] tracking-tight text-ink lg:text-[4rem] ta:text-[clamp(1.6rem,7vw,3.4rem)] ta:leading-[1.25] ta:lg:text-[2.9rem]">
              <span className="sp-reveal block">{sx.title[0]}</span>
              <span className="sp-reveal block bg-gradient-to-r from-brand-500 via-sage-600 to-brand-500 bg-clip-text text-transparent">
                {sx.title[1]}
              </span>
            </h1>

            <p className="sp-reveal mt-4 max-w-2xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">
              {sx.subtitle}
            </p>
          </div>
        </section>

        {/* ── the stage: the move plays by itself ── */}
        <section aria-label={sx.switchLabel} className="bg-cream-50 pb-10 sm:pb-14">
          <div className="mx-auto max-w-7xl px-3 min-[360px]:px-4 sm:px-8">
            {/* cargo switch (phones: full width above the stage, so it never covers the scene) */}
            <div className="mb-3 sm:hidden">
              <CargoSwitch label={sx.switchLabel} cargo={cargo} labels={sx.items} onChoose={choose} full />
            </div>

            <div
              ref={stage}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") step(1);
                else if (e.key === "ArrowLeft") step(-1);
              }}
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
              className="group/stage relative aspect-[3/4] max-h-[76svh] w-full overflow-hidden rounded-[26px] border border-white/80 bg-[radial-gradient(ellipse_at_50%_32%,#fdfcf8_0%,#f5efe2_56%,#e8dec9_100%)] shadow-[0_24px_60px_-15px_rgba(20,56,45,0.14)] ring-1 ring-brand-500/12 outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 sm:aspect-[4/3] lg:aspect-auto lg:h-[min(74vh,640px)] lg:max-h-none sm:rounded-[34px]"
            >
              {/* Subtle top studio vignette highlight */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white/35 to-transparent"
              />

              <div className="absolute inset-0">
                <MoveCanvas
                  key={layout.tall ? "tall" : "wide"}
                  progRef={progRef}
                  cargo={cargo}
                  active={active}
                  layout={layout}
                  tags={sx.tags}
                />
              </div>

              {/* cargo switch (tablet / desktop: on the stage) */}
              <div className="absolute inset-x-0 top-5 hidden justify-center px-3 sm:flex">
                <CargoSwitch label={sx.switchLabel} cargo={cargo} labels={sx.items} onChoose={choose} />
              </div>

              {/* play / pause */}
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? sx.pause : sx.play}
                className="absolute bottom-3 right-3 grid size-10 place-items-center rounded-full border border-white/80 bg-white/85 text-brand-500 shadow-[0_8px_24px_-4px_rgba(20,56,45,0.18)] ring-1 ring-brand-500/10 backdrop-blur-xl transition-all duration-300 hover:scale-105 hover:bg-white active:scale-95 sm:bottom-5 sm:right-5 sm:size-11"
              >
                {playing ? <Pause className="size-4" /> : <Play className="size-4 translate-x-[1px]" />}
              </button>

              {/* caption (tablet / desktop) */}
              <div className="absolute bottom-5 left-5 hidden w-[390px] sm:block">
                <Caption key={`${moment}-${lang}`} n={moment} title={m.title} text={m.text} label={sx.momentLabel} />
              </div>
            </div>

            {/* caption (phones) — fixed height so the step row below never jumps; ‹ › change step */}
            <div className="mt-3 sm:hidden">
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
            </div>

            {/* step buttons with progress */}
            <ol className="mt-3.5 grid grid-cols-5 gap-1.5 sm:mt-5 sm:gap-3">
              {sx.moments.map((mo, i) => {
                const isCurrent = i === moment;
                const isPast = i < moment;
                return (
                  <li key={mo.title}>
                    <button
                      type="button"
                      onClick={() => jump(i)}
                      aria-current={isCurrent ? "step" : undefined}
                      className={cn(
                        "group/step flex h-full w-full flex-col gap-2 rounded-xl px-1 py-2 text-center transition-all duration-300 sm:rounded-2xl sm:px-3.5 sm:py-3 sm:text-left",
                        isCurrent
                          ? "bg-white/90 shadow-[0_8px_24px_-6px_rgba(20,56,45,0.1)] ring-1 ring-brand-500/20 backdrop-blur-md"
                          : "hover:bg-white/60 active:scale-[0.98]"
                      )}
                    >
                      <span className="relative h-1.5 overflow-hidden rounded-full bg-brand-500/10">
                        <span
                          ref={(el) => {
                            bars.current[i] = el;
                          }}
                          className="absolute inset-0 origin-left scale-x-0 rounded-full bg-gradient-to-r from-brand-500 to-sage-600 transition-opacity"
                        />
                      </span>
                      <span className="flex items-baseline justify-center gap-1.5 sm:justify-start">
                        <span
                          className={cn(
                            "hidden font-display text-[12px] font-extrabold transition-colors sm:inline",
                            isCurrent ? "text-brand-500" : isPast ? "text-sage-600/80" : "text-sage-600/50"
                          )}
                        >
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span
                          className={cn(
                            "line-clamp-2 text-[11px] font-semibold leading-tight transition-colors sm:text-[13.5px] ta:text-[9px] ta:sm:text-[12.5px]",
                            isCurrent ? "text-ink" : "text-ink-soft group-hover/step:text-ink"
                          )}
                        >
                          {mo.title}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* ── what's included + plan my move ── */}
        <section className="bg-cream-50 pb-16 sm:pb-24">
          <div
            key={`${cargo}-${lang}`}
            className="mx-auto grid max-w-6xl items-start gap-4 px-4 min-[360px]:px-5 sm:gap-6 sm:px-8 lg:grid-cols-[1fr_1.15fr]"
          >
            <div className="rounded-[28px] border border-white/75 bg-gradient-to-b from-white/80 to-canvas p-5 shadow-[0_18px_45px_-15px_rgba(20,56,45,0.08)] ring-1 ring-brand-500/10 backdrop-blur-sm sm:p-7">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 text-cream-100 shadow-glow ring-1 ring-white/20">
                  <CargoIcon id={cargo} />
                </span>
                <div>
                  <h2 className="text-[22px] font-bold leading-tight text-ink sm:text-[26px] ta:text-[19px] ta:sm:text-[22px]">
                    {t.serviceNames[cargo]}
                  </h2>
                </div>
              </div>

              <p className="mt-3.5 text-[14px] leading-relaxed text-ink-soft sm:text-[15.5px] ta:text-[13px]">
                {item.tagline}
              </p>

              <div className="my-5 h-px bg-gradient-to-r from-brand-500/12 via-brand-500/6 to-transparent" />

              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:tracking-normal">
                {sx.includedTitle}
              </p>
              <ul className="mt-3.5 grid gap-2.5">
                {item.points.map((p) => (
                  <li
                    key={p}
                    className="group/pt flex items-start gap-2.5 rounded-xl px-1.5 py-1 text-[13.5px] font-medium leading-snug text-ink transition-colors hover:bg-white/65 sm:text-[14.5px] ta:text-[12.5px]"
                  >
                    <span className="mt-0.5 grid size-[19px] shrink-0 place-items-center rounded-full bg-cream-200 text-brand-500 ring-1 ring-brand-500/15 transition-transform duration-300 group-hover/pt:scale-110 group-hover/pt:bg-brand-500 group-hover/pt:text-cream-100">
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
        "rounded-[22px] border border-white/85 bg-white/90 shadow-[0_14px_34px_-8px_rgba(20,56,45,0.16)] ring-1 ring-brand-500/10 backdrop-blur-xl sm:rounded-[24px] sm:p-5",
        nav ? "flex min-h-[120px] items-stretch gap-2.5 p-3.5 ta:min-h-[138px]" : "animate-[hero-fade-up_0.55s_cubic-bezier(.22,1,.36,1)_both] p-4"
      )}
    >
      <div key={anim} className={cn("min-w-0 flex-1", nav && "animate-[hero-fade-up_0.45s_cubic-bezier(.22,1,.36,1)_both]")}>
        <div className="flex items-center gap-3">
          <span className="font-display text-[26px] font-extrabold leading-none text-brand-500 sm:text-[29px]">
            {String(n + 1).padStart(2, "0")}
          </span>
          <div className="h-8 w-px bg-brand-500/15" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:tracking-normal">
              {label} {n + 1}/5
            </p>
            <h2 className="text-lg font-bold leading-tight text-ink ta:text-base">{title}</h2>
          </div>
        </div>
        <p className="mt-2.5 text-[13.5px] leading-snug text-ink-soft sm:text-[14.5px] ta:text-[12.5px] ta:leading-relaxed">
          {text}
        </p>
      </div>
      {nav && (
        <div className="flex shrink-0 flex-col justify-center gap-2">
          <button
            type="button"
            onClick={onPrev}
            aria-label={prevLabel}
            className="grid size-10 place-items-center rounded-full bg-cream-50 text-brand-500 ring-1 ring-brand-500/15 transition-transform active:scale-90"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label={nextLabel}
            className="grid size-10 place-items-center rounded-full bg-gradient-to-b from-brand-500 to-brand-600 text-cream-100 shadow-glow transition-transform active:scale-90"
          >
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
      className={cn(
        "gap-1 rounded-2xl border border-white/85 bg-white/85 p-1.5 shadow-[0_10px_28px_-6px_rgba(20,56,45,0.14)] ring-1 ring-brand-500/10 backdrop-blur-xl",
        full ? "grid w-full grid-cols-3" : "flex"
      )}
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
              "group/tab flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 text-[13px] font-bold transition-all duration-300 sm:h-11 sm:gap-2 sm:px-4.5 sm:text-sm ta:text-[11.5px] ta:max-[400px]:text-[10.5px] ta:sm:text-[13px]",
              on
                ? "bg-gradient-to-b from-brand-500 to-brand-600 text-cream-100 shadow-glow ring-1 ring-white/15"
                : "text-ink hover:bg-cream-200/75 active:scale-[0.97]"
            )}
          >
            <Icon
              className={cn(
                "size-4 shrink-0 transition-transform duration-300 ta:max-[400px]:hidden",
                on ? "scale-105 text-cream-100" : "text-sage-600 group-hover/tab:scale-110"
              )}
            />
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