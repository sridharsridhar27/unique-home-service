"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLenis } from "lenis/react";
import { Check, ChevronLeft, ChevronRight, HardHat, Pause, Phone, Play, Ruler, ShieldCheck, Sparkles } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import Navbar from "@/components/layout/Navbar";
import ContactDock from "@/components/layout/ContactDock";
import Footer from "@/components/layout/Footer";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { BUILD_ICON } from "@/components/services/icons";
import { gsap, useGSAP } from "@/lib/gsap";
import { BUILD_IDS, SITE, whatsappLink, type BuildId } from "@/lib/site";
import { cn } from "@/lib/utils";
import { timeline } from "./config";

const BuildCanvas = dynamic(() => import("./BuildCanvas"), { ssr: false });

/** trades whose scene is built so far — the others show "Soon" */
const BUILT: readonly BuildId[] = BUILD_IDS;
const DEFAULT: BuildId = "masonry";

const isBuildId = (v: string): v is BuildId => (BUILD_IDS as readonly string[]).includes(v);
const isBuilt = (v: BuildId) => BUILT.includes(v);

/* the URL hash (#masonry …) chooses the trade, so menu links open the right one */
const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const readHash = () => window.location.hash.slice(1);
const serverHash = () => "";

const PHONE = "(max-width: 767px)";
const subscribePhone = (cb: () => void) => {
  const mq = window.matchMedia(PHONE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const readPhone = () => window.matchMedia(PHONE).matches;
const serverPhone = () => false;

/*
 * /services/construction — "Blueprint → Build"
 * Each trade starts as a glowing drawing on a drafting floor and is built for real, step by step,
 * the way the crew does it on site. The visitor can drag the handle to build it themselves.
 */
export default function BuildServices() {
  const { t, lang } = useLanguage();
  const bx = t.build;
  const hash = useSyncExternalStore(subscribeHash, readHash, serverHash);
  const [picked, setPicked] = useState<BuildId | null>(null);
  const fromHash: BuildId = isBuildId(hash) && isBuilt(hash) ? hash : DEFAULT;
  const work: BuildId = picked ?? fromHash;
  const item = bx.items[work];
  const tl = timeline(work);

  const phone = useSyncExternalStore(subscribePhone, readPhone, serverPhone);

  const ref = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const clockRef = useRef({ t: 0 });
  const tlRef = useRef(tl);
  const playingRef = useRef(true);
  const inViewRef = useRef(false);
  const dragRef = useRef<{ on: boolean; resumeAt: number }>({ on: false, resumeAt: 0 });
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const fill = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [active, setActive] = useState(false);
  const arrived = useRef(false);
  const lenis = useLenis();

  useEffect(() => {
    tlRef.current = timeline(work);
  }, [work]);

  // autoplay clock: runs while the stage is on screen, not paused and not being dragged; loops at the end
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
      const c = clockRef.current;
      const { starts, durations, total, stepAt } = tlRef.current;
      const d = dragRef.current;
      if (playingRef.current && inViewRef.current && !document.hidden && !d.on && now > d.resumeAt) {
        c.t += dt;
        if (c.t >= total) c.t = 0;
      }
      const s = stepAt(c.t);
      if (s !== shown) {
        shown = s;
        setStep(s);
      }
      bars.current.forEach((el, i) => {
        if (!el) return;
        const f = i < s ? 1 : i > s ? 0 : Math.min(1, (c.t - starts[i]) / durations[i]);
        el.style.transform = `scaleX(${f})`;
      });
      const p = Math.min(1, c.t / total);
      if (fill.current) fill.current.style.transform = `scaleX(${p})`;
      if (knob.current) knob.current.style.left = `${p * 100}%`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const el = stage.current;
    const io = new IntersectionObserver(
      ([e]) => {
        inViewRef.current = e.isIntersecting;
        setActive(e.isIntersecting);
      },
      { threshold: 0.2 }
    );
    if (el) io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  const seek = useCallback((time = 0) => {
    clockRef.current.t = time;
  }, []);

  // dev only: lets the local preview harness jump to an exact moment
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    (window as unknown as { __buildSeek?: (t: number) => void }).__buildSeek = seek;
  }, [seek]);

  const togglePlay = () => {
    playingRef.current = !playingRef.current;
    setPlaying(playingRef.current);
  };
  const jump = (i: number) => seek(tl.starts[i] + 0.01);
  const go = (dir: 1 | -1) => jump((step + dir + 4) % 4);

  // the build handle: drag along the track to build (or un-build) the work
  const scrub = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    seek(p * tl.total * 0.999);
  };
  const scrubStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current.on = true;
    scrub(e);
  };
  const scrubMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.on) scrub(e);
  };
  const scrubEnd = () => {
    dragRef.current = { on: false, resumeAt: performance.now() + 1500 };
  };

  const scrollToStage = useCallback(() => {
    const el = stage.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - (phone ? 150 : 110);
    if (lenis) lenis.scrollTo(top, { duration: 1.2 });
    else window.scrollTo({ top, behavior: "smooth" });
  }, [lenis, phone]);

  // opened from /services/construction#masonry → go straight to the animation
  useEffect(() => {
    if (arrived.current || !isBuildId(readHash())) return;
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
      seek();
      if (isBuildId(readHash())) scrollToStage();
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [scrollToStage, seek]);

  const choose = (next: BuildId) => {
    if (next === work || !isBuilt(next)) return;
    setPicked(next);
    seek();
    window.history.replaceState(null, "", `#${next}`);
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".bc-reveal", { y: 34, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.15 });
      });
    },
    { scope: ref }
  );

  const s = item.steps[step];
  const checks = "checks" in item ? item.checks : [];
  const switcher = <WorkSwitch label={bx.switchLabel} soon={bx.soon} work={work} labels={bx.items} onChoose={choose} />;

  return (
    <>
      <Navbar />
      <main id="top" className="pb-24 md:pb-0">
        {/* ── header ── */}
        <section ref={ref} className="relative isolate overflow-x-clip bg-cream-50 pb-8 sm:pb-12">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -left-40 -top-20 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.8),transparent)] lg:size-[680px]" />
            <div className="absolute -right-32 top-24 size-[360px] rounded-full bg-[radial-gradient(closest-side,rgb(127_227_255/0.14),transparent)] lg:size-[520px]" />
            <div className="absolute inset-0 bg-[linear-gradient(rgb(23_61_50/0.05)_1px,transparent_1px),linear-gradient(90deg,rgb(23_61_50/0.05)_1px,transparent_1px)] bg-size-[28px_28px] mask-[radial-gradient(ellipse_at_30%_10%,black,transparent_60%)]" />
          </div>

          <div key={lang} className="mx-auto max-w-7xl px-4 pt-24 min-[360px]:px-5 sm:px-8 sm:pt-32 lg:pt-36">
            <nav aria-label="Breadcrumb" className="bc-reveal flex flex-wrap items-center gap-x-1.5 gap-y-1 whitespace-nowrap text-[13px] font-medium text-ink-soft ta:text-[12px]">
              <Link href="/" className="transition-colors hover:text-brand-500">
                {t.page.home}
              </Link>
              <ChevronRight className="size-3.5 opacity-50" />
              <span>{t.page.services}</span>
              <ChevronRight className="size-3.5 opacity-50" />
              <span className="font-semibold text-brand-500">{bx.eyebrow}</span>
            </nav>

            <span className="bc-reveal mt-6 inline-flex items-center gap-2 rounded-full bg-canvas px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 ring-1 ring-brand-500/10 ta:tracking-normal">
              <Sparkles className="size-3.5" />
              {bx.eyebrow} · {String(BUILD_IDS.length).padStart(2, "0")}
            </span>
            <h1 className="mt-4 text-[clamp(2.1rem,9.4vw,4.75rem)] font-bold leading-[1.02] text-ink lg:text-[4rem] ta:text-[clamp(1.55rem,6.8vw,3.3rem)] ta:leading-[1.25] ta:lg:text-[2.8rem]">
              <span className="bc-reveal block">{bx.title[0]}</span>
              <span className="bc-reveal block text-sage-600">{bx.title[1]}</span>
            </h1>
            <p className="bc-reveal mt-4 max-w-2xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">{bx.subtitle}</p>
          </div>
        </section>

        {/* ── the stage + controls ── */}
        <section aria-label={bx.switchLabel} className="bg-cream-50 pb-10 sm:pb-14">
          <div className="mx-auto grid max-w-7xl items-start gap-3 px-3 min-[360px]:px-4 sm:gap-4 sm:px-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-8">
            <div className="lg:hidden">{switcher}</div>

            <div
              ref={stage}
              className="relative aspect-[4/5] max-h-[78svh] w-full select-none overflow-hidden rounded-[26px] bg-[#0f2b23] shadow-soft ring-1 ring-brand-500/10 sm:aspect-[4/3] sm:rounded-[32px] lg:aspect-auto lg:h-[min(76vh,660px)] lg:max-h-none"
            >
              <BuildCanvas key={work} id={work} clockRef={clockRef} active={active} tall={phone} checkLabels={checks} />

              {/* blueprint corner mark */}
              <span className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-[#0b221c]/70 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#a9ecff] ring-1 ring-[#7fe3ff]/25 backdrop-blur-md ta:tracking-normal sm:left-5 sm:top-5 sm:text-[12px]">
                <Ruler className="size-3.5" />
                {item.label}
              </span>

              {/* done */}
              {step === 3 && (
                <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center sm:top-5">
                  <span
                    key={`${work}-${lang}`}
                    className="flex animate-[hero-fade-up_0.6s_1.6s_ease-out_both] items-center gap-2.5 rounded-full bg-cream-100 py-2 pl-2 pr-5 text-[15px] font-bold text-brand-500 shadow-glow ring-4 ring-white/20 ta:text-[13px] sm:text-[17px]"
                  >
                    <span className="grid size-9 place-items-center rounded-full bg-brand-500 text-cream-100">
                      <ShieldCheck className="size-5" />
                    </span>
                    {item.done}
                  </span>
                </div>
              )}

              {/* build handle + play/pause */}
              <div className="absolute inset-x-3 bottom-3 flex items-center gap-2.5 sm:inset-x-5 sm:bottom-5">
                <div
                  role="slider"
                  aria-label={bx.handle}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round((step / 3) * 100)}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight") go(1);
                    if (e.key === "ArrowLeft") go(-1);
                  }}
                  onPointerDown={scrubStart}
                  onPointerMove={scrubMove}
                  onPointerUp={scrubEnd}
                  onPointerCancel={scrubEnd}
                  className="group relative h-11 flex-1 cursor-grab touch-none rounded-full bg-[#0b221c]/75 px-5 ring-1 ring-[#7fe3ff]/20 backdrop-blur-md active:cursor-grabbing"
                >
                  <span className="pointer-events-none absolute inset-y-0 left-5 right-5 flex items-center">
                    <span className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#7fe3ff]/15">
                      <span ref={fill} className="absolute inset-0 origin-left scale-x-0 rounded-full bg-gradient-to-r from-[#7fe3ff] via-[#ffb36b] to-cream-100" />
                    </span>
                    {tl.starts.slice(1).map((st) => (
                      <span key={st} className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 rounded-full bg-cream-100/40" style={{ left: `${(st / tl.total) * 100}%` }} />
                    ))}
                    <span ref={knob} className="absolute top-1/2 left-0">
                      <span className="grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-cream-100 text-brand-500 shadow-[0_6px_18px_rgb(0_0_0/0.35)] ring-4 ring-[#ffb36b]/35 transition-transform group-active:scale-110">
                        <HardHat className="size-4" />
                      </span>
                    </span>
                  </span>
                  <span className="pointer-events-none absolute -top-6 left-4 text-[11px] font-semibold text-cream-100/80 ta:text-[10px]">{bx.handle}</span>
                </div>
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? bx.pause : bx.play}
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-cream-100/90 text-brand-500 shadow-soft backdrop-blur-md transition hover:bg-white"
                >
                  {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
                </button>
              </div>
            </div>

            <div className="contents lg:flex lg:flex-col lg:gap-5 lg:self-center">
              <div className="hidden lg:block">{switcher}</div>

              <Caption
                n={step}
                title={s.title}
                text={s.text}
                label={bx.stepLabel}
                anim={`${work}-${step}-${lang}`}
                onPrev={() => go(-1)}
                onNext={() => go(1)}
                prevLabel={bx.prev}
                nextLabel={bx.next}
              />

              <ol className="grid grid-cols-4 gap-1 sm:gap-3 lg:grid-cols-2 lg:gap-2">
                {item.steps.map((st, i) => (
                  <li key={st.title}>
                    <button
                      type="button"
                      onClick={() => jump(i)}
                      aria-current={i === step ? "step" : undefined}
                      className={cn(
                        "flex h-full w-full flex-col gap-1.5 rounded-xl px-0.5 py-2 text-center transition-colors sm:rounded-2xl sm:px-3 sm:py-2.5 sm:text-left",
                        i === step ? "bg-canvas ring-1 ring-brand-500/15" : "hover:bg-canvas/70"
                      )}
                    >
                      <span className="relative h-1 overflow-hidden rounded-full bg-brand-500/12">
                        <span
                          ref={(el) => {
                            bars.current[i] = el;
                          }}
                          className="absolute inset-0 origin-left scale-x-0 rounded-full bg-brand-500"
                        />
                      </span>
                      <span className="flex items-baseline justify-center gap-1.5 sm:justify-start">
                        <span className="hidden font-display text-[12px] font-extrabold text-sage-600 sm:inline">{String(i + 1).padStart(2, "0")}</span>
                        <span className={cn("line-clamp-2 text-[11.5px] font-semibold leading-tight sm:text-[13.5px] ta:text-[9.5px] ta:sm:text-[12.5px]", i === step ? "text-ink" : "text-ink-soft")}>
                          {st.title}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ── what's included + enquire (a full booking form comes in a later step) ── */}
        <section className="bg-cream-50 pb-16 sm:pb-24">
          <div key={`${work}-${lang}`} className="mx-auto grid max-w-6xl items-stretch gap-4 px-4 min-[360px]:px-5 sm:gap-6 sm:px-8 lg:grid-cols-[1.2fr_1fr]">
            <div className="rounded-[28px] bg-canvas p-5 ring-1 ring-brand-500/10 sm:p-7">
              <div className="flex items-center gap-2.5">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-500 text-cream-100 shadow-glow">
                  <WorkIcon id={work} />
                </span>
                <h2 className="text-[22px] font-bold leading-tight text-ink sm:text-[26px] ta:text-[19px] ta:sm:text-[22px]">{t.serviceNames[work]}</h2>
              </div>
              <p className="mt-3 text-[14px] leading-relaxed text-ink-soft sm:text-[15.5px] ta:text-[13px]">{item.tagline}</p>
              <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:tracking-normal">{bx.includedTitle}</p>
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

            <div className="relative isolate flex flex-col justify-between overflow-hidden rounded-[28px] bg-brand-500 p-5 text-cream-100 sm:p-7">
              <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(rgb(127_227_255/0.07)_1px,transparent_1px),linear-gradient(90deg,rgb(127_227_255/0.07)_1px,transparent_1px)] bg-size-[24px_24px]" />
              <div aria-hidden className="absolute -right-16 -top-16 -z-10 size-56 rounded-full bg-[radial-gradient(closest-side,rgb(255_179_107/0.3),transparent)]" />
              <div>
                <span className="grid size-11 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15">
                  <HardHat className="size-5 text-cream-300" />
                </span>
                <p className="mt-4 text-[15px] leading-relaxed text-cream-100/85 sm:text-[16.5px] ta:text-[13.5px]">{bx.bookText}</p>
              </div>
              <div className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <a
                  href={whatsappLink(item.message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-12 items-center justify-center gap-2 rounded-full bg-cream-100 px-5 text-[14.5px] font-bold text-brand-500 transition-colors hover:bg-white ta:text-[13px]"
                >
                  <FaWhatsapp className="size-5 text-whatsapp" />
                  {bx.book}
                </a>
                <a
                  href={`tel:${SITE.phone}`}
                  className="flex h-12 items-center justify-center gap-2 rounded-full px-5 text-[14.5px] font-bold text-cream-100 ring-1 ring-white/25 transition-colors hover:bg-white/10 ta:text-[13px]"
                >
                  <Phone className="size-4" />
                  {t.actions.callNow}
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <ContactDock />
    </>
  );
}

/** "02 · Lay — Bricks are laid course by course …" with ‹ › buttons */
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
  anim: string;
  onPrev: () => void;
  onNext: () => void;
  prevLabel: string;
  nextLabel: string;
}) {
  return (
    <div className="flex min-h-[112px] items-stretch gap-2 rounded-[20px] bg-white/90 p-3.5 shadow-soft ring-1 ring-brand-500/10 ta:min-h-[132px] sm:rounded-[22px] sm:p-5">
      <div key={anim} className="min-w-0 flex-1 animate-[hero-fade-up_0.5s_ease-out_both]">
        <div className="flex items-center gap-3">
          <span className="font-display text-[26px] font-extrabold leading-none text-sage-600 sm:text-[28px]">{String(n + 1).padStart(2, "0")}</span>
          <div className="h-8 w-px bg-brand-500/15" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft ta:tracking-normal">
              {label} {n + 1}/4
            </p>
            <h2 className="text-lg font-bold leading-tight text-ink ta:text-base">{title}</h2>
          </div>
        </div>
        <p className="mt-2 text-[13.5px] leading-snug text-ink-soft sm:text-[14.5px] ta:text-[12.5px] ta:leading-relaxed">{text}</p>
      </div>
      <div className="flex shrink-0 flex-col justify-center gap-2">
        <button type="button" onClick={onPrev} aria-label={prevLabel} className="grid size-10 place-items-center rounded-full bg-cream-50 text-brand-500 ring-1 ring-brand-500/15 active:scale-95">
          <ChevronLeft className="size-5" />
        </button>
        <button type="button" onClick={onNext} aria-label={nextLabel} className="grid size-10 place-items-center rounded-full bg-brand-500 text-cream-100 shadow-glow active:scale-95">
          <ChevronRight className="size-5" />
        </button>
      </div>
    </div>
  );
}

/** the six trades; the ones not built yet are greyed with "Soon" */
function WorkSwitch({
  label,
  soon,
  work,
  labels,
  onChoose,
}: {
  label: string;
  soon: string;
  work: BuildId;
  labels: Record<BuildId, { label: string }>;
  onChoose: (id: BuildId) => void;
}) {
  return (
    <div>
      <p className="mb-2 hidden text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:tracking-normal lg:block">{label}</p>
      <div role="tablist" aria-label={label} className="grid grid-cols-3 gap-1 rounded-2xl bg-white/85 p-1 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md">
        {BUILD_IDS.map((id) => {
          const Icon = BUILD_ICON[id];
          const on = id === work;
          const ready = isBuilt(id);
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={on}
              aria-disabled={!ready}
              onClick={() => onChoose(id)}
              className={cn(
                "relative flex h-11 min-w-0 last:odd:col-span-3 items-center justify-center gap-1.5 rounded-xl px-1 text-[12.5px] font-bold transition-all sm:h-12 sm:gap-2 sm:text-sm ta:text-[10.5px] ta:sm:text-[12.5px]",
                on ? "bg-brand-500 text-cream-100 shadow-glow" : ready ? "text-ink hover:bg-cream-200/70 active:scale-[0.97]" : "cursor-not-allowed text-ink-soft/60"
              )}
            >
              <Icon className="size-4 shrink-0 ta:max-[400px]:hidden" />
              <span className="truncate">{labels[id].label}</span>
              {!ready && (
                <span className="absolute -top-1.5 right-0.5 rounded-full bg-cream-200 px-1.5 py-px text-[8.5px] font-bold uppercase leading-tight tracking-wide text-sage-600 ring-1 ring-white ta:px-1 ta:text-[7.5px] ta:tracking-normal">
                  {soon}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function WorkIcon({ id }: { id: BuildId }) {
  const Icon = BUILD_ICON[id];
  return <Icon className="size-5" />;
}
