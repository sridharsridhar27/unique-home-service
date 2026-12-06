"use client";

import { useCallback, useRef, type ComponentType, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Check, Sparkles } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import WipeLayers from "@/components/services/WipeLayers";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { SERVICE_IDS, whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";

export type CleaningId = keyof ReturnType<typeof useLanguage>["t"]["services"]["items"];

type Props = {
  id: CleaningId;
  index: number;
  Icon: ComponentType<{ className?: string }>;
  Scene: ComponentType<{ dirty?: boolean }>;
};

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const SWIPE_EVERY = 3; // seconds between squeegee passes
const SWIPE_TIME = 1.2; // seconds one pass takes

/*
 * One cleaning service = one "wipe card".
 *  • Auto-swipe: every 3 s the squeegee sweeps across (dirty → clean, then back), while the
 *    card is on screen. --wipe (0 → 1) clips the dirty room away to show the clean one.
 *  • The squeegee handle can be dragged (or moved with ← →); auto-swipe pauses, then resumes.
 *  • At 100% the card gets .is-clean → sparkles, floor glint and the "Spotless" badge.
 *  • Everything per-frame is CSS variables + classes, so React never re-renders while scrolling.
 */
export default function WipeCard({ id, index, Icon, Scene }: Props) {
  const { t } = useLanguage();
  const s = t.services;
  const item = s.items[id];
  const name = t.serviceNames[id];

  const panelRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const dragging = useRef(false);
  const state = useRef({ w: 0 });
  const auto = useRef<gsap.core.Animation | null>(null);
  const inView = useRef(false);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const apply = useCallback((w: number) => {
    const card = cardRef.current;
    if (!card) return;
    card.style.setProperty("--wipe", w.toFixed(4));
    card.classList.toggle("is-started", w > 0.015);
    card.classList.toggle("is-clean", w > 0.985);
    const pct = String(Math.round(w * 100));
    if (percentRef.current) percentRef.current.textContent = `${pct}%`;
    handleRef.current?.setAttribute("aria-valuenow", pct);
  }, []);

  /** (re)start the 3-second auto-swipe from wherever the squeegee is now */
  const startAuto = useCallback(() => {
    auto.current?.kill();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !inView.current) return;
    const from = state.current.w;
    const target = from > 0.5 ? 0 : 1;
    // finish the current pass, then sweep every SWIPE_EVERY seconds (yoyo = clean ⇄ dirty)
    auto.current = gsap
      .timeline({ onUpdate: () => apply(state.current.w) })
      .to(state.current, { w: target, duration: SWIPE_TIME * Math.abs(target - from), ease: "power2.inOut", delay: 0.5 })
      .to(state.current, {
        w: 1 - target,
        duration: SWIPE_TIME,
        ease: "power2.inOut",
        delay: SWIPE_EVERY - SWIPE_TIME,
        repeat: -1,
        yoyo: true,
        repeatDelay: SWIPE_EVERY - SWIPE_TIME,
      });
  }, [apply]);

  const setManual = useCallback(
    (w: number) => {
      auto.current?.kill();
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
      cardRef.current?.classList.add("is-touched");
      state.current.w = clamp01(w);
      apply(state.current.w);
    },
    [apply]
  );
  const resumeSoon = useCallback(() => {
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(startAuto, 3500);
  }, [startAuto]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // auto-swipe only while the card is on screen (saves battery)
        ScrollTrigger.create({
          trigger: cardRef.current,
          start: "top 85%",
          end: "bottom 10%",
          onToggle: (self) => {
            inView.current = self.isActive;
            if (self.isActive) startAuto();
            else auto.current?.pause();
          },
        });
        // card rises in once
        gsap.from(cardRef.current, {
          y: 60,
          opacity: 0,
          scale: 0.97,
          duration: 1,
          ease: "power3.out",
          scrollTrigger: { trigger: cardRef.current, start: "top 90%", once: true },
        });
        return () => {
          auto.current?.kill();
          if (resumeTimer.current) clearTimeout(resumeTimer.current);
        };
      });
      // reduced motion: show the finished, clean result
      mm.add("(prefers-reduced-motion: reduce)", () => {
        state.current.w = 1;
        apply(1);
      });
    },
    { scope: panelRef }
  );

  // ── drag the squeegee ──
  const fromPointer = (clientX: number) => {
    const r = stageRef.current?.getBoundingClientRect();
    if (!r) return;
    setManual((clientX - r.left) / r.width);
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault(); // no native image drag / text selection while dragging
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    fromPointer(e.clientX);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) fromPointer(e.clientX);
  };
  const onPointerUp = () => {
    dragging.current = false;
    resumeSoon();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 0.25 : 0.1;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") setManual(state.current.w + step);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") setManual(state.current.w - step);
    else if (e.key === "Home") setManual(0);
    else if (e.key === "End") setManual(1);
    else return;
    e.preventDefault();
    resumeSoon();
  };

  const number = String(index + 1).padStart(2, "0");
  const total = String(SERVICE_IDS.length).padStart(2, "0");

  return (
    <div ref={panelRef} id={`service-${id}`} className="svc-panel scroll-mt-24 px-4 py-2.5 min-[360px]:px-5 sm:px-8 sm:py-4">
      <div>
        <article
          ref={cardRef}
          className={cn(
            "svc-card mx-auto flex max-w-7xl flex-col lg:max-w-6xl gap-3 overflow-hidden rounded-[26px] bg-cream-50 p-2.5 shadow-soft ring-1 ring-brand-500/10",
            "sm:rounded-[32px] sm:p-3 lg:grid lg:h-[min(520px,calc(100svh-10rem))] lg:min-h-[440px] lg:grid-cols-[1.45fr_1fr] lg:gap-7 lg:p-3",
            "short:grid short:grid-cols-[1.15fr_1fr] short:gap-4"
          )}
          style={{ "--wipe": 0 } as CSSProperties}
        >
          {/* ═════ Stage: clean room under a dirty room, split by the squeegee ═════ */}
          <div
            ref={stageRef}
            role="img"
            aria-label={`${name} — ${s.before} / ${s.after}`}
            className="relative h-[clamp(230px,64vw,420px)] select-none overflow-hidden rounded-[20px] bg-cream-200 sm:rounded-[24px] lg:h-full short:h-full short:min-h-[260px]"
          >
            <WipeLayers id={id} Scene={Scene} />

            {/* Before / After tags */}
            <span className="svc-after pointer-events-none absolute left-3 top-3 rounded-full bg-brand-500/90 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-cream-100 backdrop-blur ta:tracking-normal">
              {s.after}
            </span>
            <span className="svc-before pointer-events-none absolute right-3 top-3 rounded-full bg-black/45 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur ta:tracking-normal">
              {s.before}
            </span>

            {/* squeegee blade (follows --wipe) */}
            <div aria-hidden className="svc-squeegee pointer-events-none absolute inset-y-0 w-0">
              <div className="absolute inset-y-0 right-0 w-16 bg-linear-to-r from-transparent to-white/40" />
              <div className="absolute inset-y-[-2px] left-[-3px] w-[6px] rounded-full bg-linear-to-b from-[#2b5c4b] via-[#173d32] to-[#2b5c4b] shadow-[0_0_18px_rgb(255_255_255/0.75)]" />
              <div className="absolute inset-y-0 left-[3px] w-[3px] bg-[#8dbf9f]/80" />
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className="svc-drip absolute left-[-1px] size-[5px] rounded-full bg-white/90"
                  style={{ top: `${14 + i * 21}%`, animationDelay: `${i * 0.37}s` } as CSSProperties}
                />
              ))}
            </div>

            {/* draggable handle */}
            <div
              ref={handleRef}
              role="slider"
              tabIndex={0}
              aria-label={s.drag}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={0}
              aria-valuetext={name}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onKeyDown={onKeyDown}
              className="svc-handle absolute top-1/2 z-10 grid size-12 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none place-items-center rounded-full bg-cream-50 text-brand-500 shadow-[0_10px_30px_-6px_rgb(10_31_25/0.55)] ring-4 ring-white/70 outline-none transition-shadow focus-visible:ring-cream-300 active:scale-95"
            >
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m8 7-5 5 5 5M16 7l5 5-5 5" />
              </svg>
              <span aria-hidden className="svc-handle-ping absolute inset-0 rounded-full ring-2 ring-white/80" />
            </div>

            {/* first-time hint */}
            <span className="svc-hint pointer-events-none absolute bottom-3 right-3 flex max-w-[60%] items-center gap-1.5 rounded-full bg-black/45 px-3 py-1.5 text-[11.5px] font-semibold text-white backdrop-blur">
              <span className="svc-hint-dot size-1.5 rounded-full bg-cream-300" />
              {s.hint}
            </span>

            {/* finished badge */}
            <span className="svc-badge pointer-events-none absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-brand-500 py-1.5 pl-1.5 pr-3.5 text-[13px] font-bold text-cream-100 shadow-glow">
              <span className="grid size-6 place-items-center rounded-full bg-cream-300 text-brand-500">
                <Check className="size-3.5" />
              </span>
              {s.spotless}
              <Sparkles className="size-3.5 text-cream-300" />
            </span>
          </div>

          {/* ═════ Info ═════ */}
          <div className="relative flex shrink-0 flex-col px-1.5 pb-1.5 lg:justify-center lg:px-1 lg:py-4 lg:pr-5 short:justify-center short:overflow-y-auto short:py-1">
            {/* big outline number (desktop) */}
            <span
              aria-hidden
              className="pointer-events-none absolute -top-2 right-0 hidden font-display text-[110px] font-extrabold leading-none text-transparent [-webkit-text-stroke:1.5px_rgb(62_122_92/0.22)] lg:block"
            >
              {number}
            </span>

            <div className="flex items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-500 text-cream-100 shadow-glow lg:size-10 lg:rounded-xl">
                <Icon className="size-[18px] lg:size-5" />
              </span>
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-sage-600 ta:tracking-normal">
                {t.tour.cleaning} · {number} / {total}
              </span>
            </div>

            <h3 className="mt-2.5 text-[22px] font-bold leading-tight text-ink sm:text-2xl lg:mt-4 lg:text-[2.1rem] lg:leading-[1.08] ta:text-[19px] ta:leading-snug ta:sm:text-[22px] lg:ta:text-[1.6rem] short:mt-1.5 short:text-lg">
              {name}
            </h3>
            <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-snug text-ink-soft sm:text-[15px] lg:mt-3 lg:line-clamp-none lg:max-w-md lg:text-[15.5px] lg:leading-relaxed ta:text-[12.5px] ta:sm:text-[14px] lg:ta:text-[14px] short:line-clamp-2 short:text-[12.5px]">
              {item.tagline}
            </p>

            {/* cleanliness meter */}
            <div className="mt-3 flex items-center gap-3 lg:mt-5">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft ta:tracking-normal">
                {s.cleanliness}
              </span>
              <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-cream-200 lg:max-w-60">
                <span className="svc-meter absolute inset-0 rounded-full bg-linear-to-r from-sage-600 to-cream-300" />
              </span>
              <span ref={percentRef} className="w-10 text-right font-display text-sm font-bold tabular-nums text-brand-500">
                0%
              </span>
            </div>

            <ul className="mt-3 grid gap-1.5 lg:mt-5 lg:gap-2 short:hidden">
              {item.points.map((p) => (
                <li key={p} className="flex items-start gap-2 text-[13px] font-medium leading-snug text-ink sm:text-sm lg:text-[15px] ta:text-[12.5px] ta:sm:text-[13.5px] lg:ta:text-[14px]">
                  <span className="mt-px grid size-[18px] shrink-0 place-items-center rounded-full bg-cream-200 text-brand-500 lg:size-5">
                    <Check className="size-3" />
                  </span>
                  {p}
                </li>
              ))}
            </ul>

            <div className="mt-4 hidden flex-wrap gap-2 lg:flex">
              {item.chips.map((c) => (
                <span key={c} className="rounded-full bg-cream-200/70 px-3 py-1.5 text-[13px] font-semibold text-brand-500 ring-1 ring-brand-500/10">
                  {c}
                </span>
              ))}
            </div>

            <a
              href={whatsappLink(item.message)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3.5 flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-brand-500 px-5 text-[14px] font-bold text-cream-100 shadow-glow transition-all hover:-translate-y-0.5 hover:bg-brand-600 active:scale-[0.98] sm:h-12 lg:mt-6 lg:w-max lg:px-6 lg:text-[15px] ta:text-[13px] short:mt-2 short:h-10"
            >
              <FaWhatsapp className="size-[18px] text-whatsapp" />
              {item.cta}
            </a>
          </div>
        </article>
      </div>
    </div>
  );
}
