"use client";

import { useCallback, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

const SWIPE_EVERY = 3; // seconds between squeegee passes
const SWIPE_TIME = 1.2; // seconds one pass takes
const RESUME_AFTER = 3500; // ms of no interaction before the auto-swipe resumes
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Before / after "wipe" controller for one card.
 *  • --wipe (0 → 1) on the card clips the dirty layer away; everything per-frame is a CSS
 *    variable or class, so React never re-renders while it animates.
 *  • Auto-swipe every 3 s while the card is on screen (ScrollTrigger); paused off-screen.
 *  • Drag the handle or use ← → Home End; auto-swipe resumes 3.5 s after the last touch.
 *  • Reduced motion: shows the clean result, no auto-swipe.
 * Returns the refs to attach (panel, card, stage, handle, percent) and the handle's event props.
 */
export function useWipe() {
  const panelRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const w = useRef({ value: 0 });
  const auto = useRef<gsap.core.Animation | null>(null);
  const inView = useRef(false);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragRect = useRef<DOMRect | null>(null);

  const apply = useCallback(
    (v: number) => {
      const card = cardRef.current;
      if (!card) return;
      card.style.setProperty("--wipe", v.toFixed(4));
      card.classList.toggle("is-started", v > 0.015);
      card.classList.toggle("is-clean", v > 0.985);
      const pct = String(Math.round(v * 100));
      if (percentRef.current) percentRef.current.textContent = `${pct}%`;
      handleRef.current?.setAttribute("aria-valuenow", pct);
    },
    [],
  );

  /** (Re)starts the auto-swipe from wherever the squeegee is now */
  const startAuto = useCallback(() => {
    auto.current?.kill();
    if (!inView.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = w.current.value;
    const target = from > 0.5 ? 0 : 1;
    // finish the current pass, then sweep back and forth every SWIPE_EVERY seconds
    auto.current = gsap
      .timeline({ onUpdate: () => apply(w.current.value) })
      .to(w.current, { value: target, duration: SWIPE_TIME * Math.abs(target - from), ease: "power2.inOut", delay: 0.5 })
      .to(w.current, {
        value: 1 - target,
        duration: SWIPE_TIME,
        ease: "power2.inOut",
        delay: SWIPE_EVERY - SWIPE_TIME,
        repeat: -1,
        yoyo: true,
        repeatDelay: SWIPE_EVERY - SWIPE_TIME,
      });
  }, [apply]);

  const setManual = useCallback(
    (v: number) => {
      auto.current?.kill();
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
      cardRef.current?.classList.add("is-touched");
      w.current.value = clamp01(v);
      apply(w.current.value);
    },
    [apply],
  );

  const resumeSoon = useCallback(() => {
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(startAuto, RESUME_AFTER);
  }, [startAuto]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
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
        // the card rises in once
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
      mm.add("(prefers-reduced-motion: reduce)", () => {
        w.current.value = 1;
        apply(1);
      });
    },
    { scope: panelRef },
  );

  /* ── pointer: the stage is measured once per drag, not on every move ── */
  const fromPointer = (clientX: number) => {
    const r = dragRect.current;
    if (r) setManual((clientX - r.left) / r.width);
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault(); // no native image drag / text selection
    dragRect.current = stageRef.current?.getBoundingClientRect() ?? null;
    e.currentTarget.setPointerCapture(e.pointerId);
    fromPointer(e.clientX);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragRect.current) fromPointer(e.clientX);
  };
  const onPointerUp = () => {
    dragRect.current = null;
    resumeSoon();
  };

  /* ── keyboard (slider pattern) ── */
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 0.25 : 0.1;
    const v = w.current.value;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") setManual(v + step);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") setManual(v - step);
    else if (e.key === "Home") setManual(0);
    else if (e.key === "End") setManual(1);
    else return;
    e.preventDefault();
    resumeSoon();
  };

  return {
    refs: { panelRef, cardRef, stageRef, handleRef, percentRef },
    handleProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onKeyDown,
    },
  };
}
