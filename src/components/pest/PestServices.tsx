"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLenis } from "lenis/react";
import { Check, ChevronLeft, ChevronRight, Pause, Play, ScanSearch, ShieldCheck, Sparkles } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import ContactDock from "@/components/layout/ContactDock";
import Footer from "@/components/layout/Footer";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { PEST_ICON } from "@/components/services/icons";
import { gsap, useGSAP } from "@/lib/gsap";
import { PEST_IDS, type PestId } from "@/lib/site";
import { cn } from "@/lib/utils";
import BookInspection from "./BookInspection";
import { DURATION, STEP, STEPS, stepAt } from "./config";

const LensCanvas = dynamic(() => import("./LensCanvas"), { ssr: false });

/** pests whose scene is built so far — the others show "Soon" */
const BUILT: readonly PestId[] = PEST_IDS;
/** what each scene reveals in Detect (0 = no number, e.g. "Ant trail & nest found") */
const FOUND: Record<PestId, number> = { cockroach: 5, termite: 3, bedbug: 6, ant: 0, snake: 1, mosquito: 3 };

const isPestId = (v: string): v is PestId => (PEST_IDS as readonly string[]).includes(v);
const isBuilt = (v: PestId) => BUILT.includes(v);

/* the URL hash (#cockroach …) chooses the pest, so menu links open the right one */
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
 * /services/pest-control — "The Inspection Lens"
 * A small 3D room plays the job by itself: inspect → detect → treat → protected.
 * The UV lens shows what the eye can't see; visitors can move it themselves.
 */
export default function PestServices() {
  const { t, lang } = useLanguage();
  const px = t.pest;
  const hash = useSyncExternalStore(subscribeHash, readHash, serverHash);
  const [picked, setPicked] = useState<PestId | null>(null);
  const fromHash: PestId = isPestId(hash) && isBuilt(hash) ? hash : "cockroach";
  const pest: PestId = picked ?? fromHash;
  const item = px.items[pest];

  const phone = useSyncExternalStore(subscribePhone, readPhone, serverPhone);

  const ref = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const clockRef = useRef({ t: 0 });
  const lensRef = useRef({ x: 0.5, y: 0.5, manualUntil: 0 });
  const playingRef = useRef(true);
  const inViewRef = useRef(false);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [active, setActive] = useState(false);
  const arrived = useRef(false);
  const lenis = useLenis();

  // autoplay clock: runs while the stage is on screen and not paused, loops at the end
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
      if (playingRef.current && inViewRef.current && !document.hidden) {
        c.t += dt;
        if (c.t >= DURATION) c.t = 0;
      }
      const s = stepAt(c.t);
      if (s !== shown) {
        shown = s;
        setStep(s);
      }
      bars.current.forEach((el, i) => {
        if (!el) return;
        const fill = i < s ? 1 : i > s ? 0 : Math.min(1, (c.t - i * STEP) / STEP);
        el.style.transform = `scaleX(${fill})`;
      });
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
    (window as unknown as { __pestSeek?: (t: number) => void }).__pestSeek = seek;
  }, [seek]);

  const togglePlay = () => {
    playingRef.current = !playingRef.current;
    setPlaying(playingRef.current);
  };
  const jump = (i: number) => seek(i * STEP + 0.01);
  const go = (dir: 1 | -1) => jump((step + dir + STEPS) % STEPS);

  // the visitor steers the lens: mouse hover, or a finger drag on phones (vertical scrolling still works)
  const steer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" || e.buttons > 0 || e.pointerType === "touch") {
      const r = e.currentTarget.getBoundingClientRect();
      lensRef.current.x = (e.clientX - r.left) / r.width;
      lensRef.current.y = (e.clientY - r.top) / r.height;
      lensRef.current.manualUntil = performance.now() + (e.pointerType === "mouse" ? 1800 : 2600);
    }
  };
  const release = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") lensRef.current.manualUntil = performance.now() + 400;
  };

  const scrollToStage = useCallback(() => {
    const el = stage.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - (phone ? 150 : 110);
    if (lenis) lenis.scrollTo(top, { duration: 1.2 });
    else window.scrollTo({ top, behavior: "smooth" });
  }, [lenis, phone]);

  // opened from /services/pest-control#cockroach → go straight to the animation
  useEffect(() => {
    if (arrived.current || !isPestId(readHash())) return;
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
      if (isPestId(readHash())) scrollToStage();
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [scrollToStage, seek]);

  const choose = (next: PestId) => {
    if (next === pest || !isBuilt(next)) return;
    setPicked(next);
    seek();
    window.history.replaceState(null, "", `#${next}`);
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".pc-reveal", { y: 34, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.15 });
      });
    },
    { scope: ref }
  );

  // snake rescue has its own step names (Locate · Rescue · Release) and end badge
  const steps = "steps" in item ? item.steps : px.steps;
  const doneLabel = "done" in item ? item.done : px.protected;
  const s = steps[step];
  const found = FOUND[pest] ? `${FOUND[pest]} ${item.pests}` : item.pests;
  const chipText = step === 1 ? `${found} ${px.found}` : step === 2 ? item.treat : null;

  const switcher = (
    <PestSwitch label={px.switchLabel} soon={px.soon} pest={pest} labels={px.items} onChoose={choose} />
  );

  return (
    <>
      <Navbar />
      <main id="top" className="pb-24 md:pb-0">
        {/* ── header ── */}
        <section ref={ref} className="relative isolate overflow-x-clip bg-cream-50 pb-8 sm:pb-12">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -left-40 -top-20 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.8),transparent)] lg:size-[680px]" />
            <div className="absolute -right-32 top-24 size-[360px] rounded-full bg-[radial-gradient(closest-side,rgb(150_120_230/0.16),transparent)] lg:size-[520px]" />
            <div className="absolute inset-0 bg-[radial-gradient(rgb(23_61_50/0.06)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_30%_10%,black,transparent_60%)]" />
          </div>

          <div key={lang} className="mx-auto max-w-7xl px-4 pt-24 min-[360px]:px-5 sm:px-8 sm:pt-32 lg:pt-36">
            <nav aria-label="Breadcrumb" className="pc-reveal flex flex-wrap items-center gap-x-1.5 gap-y-1 whitespace-nowrap text-[13px] font-medium text-ink-soft ta:text-[12px]">
              <Link href="/" className="transition-colors hover:text-brand-500">
                {t.page.home}
              </Link>
              <ChevronRight className="size-3.5 opacity-50" />
              <span>{t.page.services}</span>
              <ChevronRight className="size-3.5 opacity-50" />
              <span className="font-semibold text-brand-500">{px.eyebrow}</span>
            </nav>

            <span className="pc-reveal mt-6 inline-flex items-center gap-2 rounded-full bg-canvas px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 ring-1 ring-brand-500/10 ta:tracking-normal">
              <Sparkles className="size-3.5" />
              {px.eyebrow} · {String(PEST_IDS.length).padStart(2, "0")}
            </span>
            <h1 className="mt-4 text-[clamp(2.1rem,9.4vw,4.75rem)] font-bold leading-[1.02] text-ink lg:text-[4rem] ta:text-[clamp(1.55rem,6.8vw,3.3rem)] ta:leading-[1.25] ta:lg:text-[2.8rem]">
              <span className="pc-reveal block">{px.title[0]}</span>
              <span className="pc-reveal block text-sage-600">{px.title[1]}</span>
            </h1>
            <p className="pc-reveal mt-4 max-w-2xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">{px.subtitle}</p>
          </div>
        </section>

        {/* ── the stage + controls ── */}
        <section aria-label={px.switchLabel} className="bg-cream-50 pb-10 sm:pb-14">
          <div className="mx-auto grid max-w-7xl items-start gap-3 px-3 min-[360px]:px-4 sm:gap-4 sm:px-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-8">
            {/* pest switch (phones / tablets: above the stage) */}
            <div className="lg:hidden">{switcher}</div>

            <div
              ref={stage}
              onPointerMove={steer}
              onPointerDown={steer}
              onPointerLeave={release}
              className="relative aspect-[4/5] max-h-[78svh] w-full touch-pan-y select-none overflow-hidden rounded-[26px] bg-[#efe7d6] shadow-soft ring-1 ring-brand-500/10 sm:aspect-[4/3] sm:rounded-[32px] lg:aspect-auto lg:h-[min(76vh,660px)] lg:max-h-none"
            >
              <LensCanvas key={pest} pest={pest} clockRef={clockRef} lensRef={lensRef} active={active} tall={phone} lensLabel={px.lens} />

              {/* found / treated chip */}
              <div className="pointer-events-none absolute left-3 top-3 sm:left-5 sm:top-5">
                {chipText && (
                  <span
                    key={`${step}-${lang}`}
                    className="flex animate-[hero-fade-up_0.5s_ease-out_both] items-center gap-2 rounded-full bg-white/90 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-bold text-ink shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md ta:text-[11px] sm:text-[13.5px]"
                  >
                    <span className={cn("grid size-7 place-items-center rounded-full", step === 1 ? "bg-[#f2b84b] text-[#3a2600]" : "bg-[#1d1238] text-[#e7deff]")}>
                      <ScanSearch className="size-3.5" />
                    </span>
                    {chipText}
                  </span>
                )}
              </div>

              {/* protected */}
              {step === 3 && (
                <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center sm:top-5">
                  <span
                    key={lang}
                    className="flex animate-[hero-fade-up_0.6s_0.6s_ease-out_both] items-center gap-2.5 rounded-full bg-brand-500 py-2 pl-2 pr-5 text-[15px] font-bold text-cream-100 shadow-glow ring-4 ring-white/60 ta:text-[13px] sm:text-[17px]"
                  >
                    <span className="grid size-9 place-items-center rounded-full bg-brand-400 text-brand-500">
                      <ShieldCheck className="size-5" />
                    </span>
                    {doneLabel}
                  </span>
                </div>
              )}

              {/* hint */}
              <span className="pointer-events-none absolute bottom-3.5 left-3 rounded-full bg-[#1d1238]/70 px-3 py-1.5 text-[11px] font-semibold text-[#e7deff] backdrop-blur-md ta:text-[10px] sm:bottom-5 sm:left-5 sm:text-[12px]">
                {px.hint}
              </span>

              <button
                type="button"
                onClick={togglePlay}
                onPointerDown={(e) => e.stopPropagation()}
                aria-label={playing ? px.pause : px.play}
                className="absolute bottom-3 right-3 grid size-10 place-items-center rounded-full bg-white/85 text-brand-500 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md transition hover:bg-white sm:bottom-5 sm:right-5 sm:size-11"
              >
                {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
              </button>
            </div>

            {/* phones: caption + steps follow the stage · desktop: one column on the right */}
            <div className="contents lg:flex lg:flex-col lg:gap-5 lg:self-center">
            <div className="hidden lg:block">{switcher}</div>

            {/* caption — fixed height so nothing below jumps; ‹ › change step */}
            <Caption
              n={step}
              title={s.title}
              text={s.text}
              label={px.stepLabel}
              anim={`${step}-${lang}`}
              onPrev={() => go(-1)}
              onNext={() => go(1)}
              prevLabel={px.prev}
              nextLabel={px.next}
            />

            {/* step buttons with progress */}
            <ol className="grid grid-cols-4 gap-1 sm:gap-3 lg:grid-cols-2 lg:gap-2">
              {steps.map((st, i) => (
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

        {/* ── what's included + book an inspection ── */}
        <section className="bg-cream-50 pb-16 sm:pb-24">
          <div key={`${pest}-${lang}`} className="mx-auto grid max-w-6xl items-start gap-4 px-4 min-[360px]:px-5 sm:gap-6 sm:px-8 lg:grid-cols-[1fr_1.15fr]">
            <div className="rounded-[28px] bg-canvas p-5 ring-1 ring-brand-500/10 sm:p-7">
              <div className="flex items-center gap-2.5">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-500 text-cream-100 shadow-glow">
                  <PestIcon id={pest} />
                </span>
                <h2 className="text-[22px] font-bold leading-tight text-ink sm:text-[26px] ta:text-[19px] ta:sm:text-[22px]">{t.serviceNames[pest]}</h2>
              </div>
              <p className="mt-3 text-[14px] leading-relaxed text-ink-soft sm:text-[15.5px] ta:text-[13px]">{item.tagline}</p>
              <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:tracking-normal">{px.includedTitle}</p>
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

            <BookInspection pest={pest} />
          </div>
        </section>
      </main>
      <Footer />
      <ContactDock />
    </>
  );
}

/** "02 · Detect — Hidden pests are found …" with ‹ › buttons */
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
              {label} {n + 1}/{STEPS}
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

/** the six pests; the ones not built yet are greyed with "Soon" */
function PestSwitch({
  label,
  soon,
  pest,
  labels,
  onChoose,
}: {
  label: string;
  soon: string;
  pest: PestId;
  labels: Record<PestId, { label: string }>;
  onChoose: (id: PestId) => void;
}) {
  return (
    <div>
      <p className="mb-2 hidden text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:tracking-normal lg:block">{label}</p>
      <div role="tablist" aria-label={label} className="grid grid-cols-3 gap-1 rounded-2xl bg-white/85 p-1 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md">
        {PEST_IDS.map((id) => {
          const Icon = PEST_ICON[id];
          const on = id === pest;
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
                "relative flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-1 text-[12.5px] font-bold transition-all sm:h-12 sm:gap-2 sm:text-sm ta:text-[10.5px] ta:sm:text-[12.5px]",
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

function PestIcon({ id }: { id: PestId }) {
  const Icon = PEST_ICON[id];
  return <Icon className="size-5" />;
}
