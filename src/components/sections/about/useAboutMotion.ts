"use client";

import type { RefObject } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

const MOTION_OK = "(prefers-reduced-motion: no-preference)";
const DESKTOP_TILT = `${MOTION_OK} and (pointer: fine) and (min-width: 1024px)`;

/**
 * All About-section animation (GSAP), scoped to the section:
 *  1. ambient loops (medallion spin, glow, floaters) — paused while the section is off-screen
 *  2. one-time arch reveal: contours → light seam → doors open → photo settles → sweep
 *  3. parallax of the photo inside the arch
 *  4. one-time copy reveal + stat counters
 *  5. desktop-only 3D tilt + pointer glare
 * Everything is skipped for visitors who prefer reduced motion (content is fully visible by default).
 */
export function useAboutMotion(sectionRef: RefObject<HTMLElement | null>, stageRef: RefObject<HTMLDivElement | null>) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(MOTION_OK, () => {
        /* 1 ── Ambient loops, running only while visible ── */
        const ambient = [
          gsap.to(".ab-spin", { rotation: 360, duration: 30, repeat: -1, ease: "none" }),
          gsap.to(".ab-glow", { scale: 1.09, opacity: 0.88, duration: 3.8, repeat: -1, yoyo: true, ease: "sine.inOut" }),
          gsap.to(".ab-float-slow", { y: -5, duration: 2.8, repeat: -1, yoyo: true, ease: "sine.inOut" }),
        ];
        const section = sectionRef.current;
        const io = section
          ? new IntersectionObserver(([entry]) => ambient.forEach((tw) => (entry.isIntersecting ? tw.resume() : tw.pause())))
          : null;
        if (section) io?.observe(section);

        /* 2 ── Arch reveal ── */
        gsap.set(".ab-door", { autoAlpha: 1, rotateY: 0, transformPerspective: 1350 });
        gsap
          .timeline({
            scrollTrigger: { trigger: stageRef.current, start: "top 74%", once: true },
            defaults: { ease: "power3.out" },
          })
          .from(".ab-glow", { scale: 0.45, autoAlpha: 0, duration: 1.45 }, 0)
          .fromTo(".ab-line-path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.35, ease: "power2.inOut", stagger: 0.16 }, 0)
          .fromTo(".ab-seam", { scaleY: 0.05, autoAlpha: 0 }, { scaleY: 1, autoAlpha: 1, duration: 0.55, ease: "power2.out" }, 0.55)
          .to(".ab-seam", { autoAlpha: 0, duration: 0.35 }, 0.95)
          .to(".ab-door-l", { rotateY: -115, duration: 1.45, ease: "power3.inOut" }, 0.9)
          .to(".ab-door-r", { rotateY: 115, duration: 1.45, ease: "power3.inOut" }, 0.9)
          .to(".ab-door", { autoAlpha: 0, duration: 0.35 }, 2.0)
          .fromTo(
            ".ab-photo",
            { scale: 1.24, filter: "brightness(1.18) saturate(0.92)" },
            { scale: 1, filter: "brightness(1) saturate(1)", duration: 2.1, ease: "power2.out", clearProps: "filter" },
            0.95,
          )
          .fromTo(".ab-sweep", { xPercent: -145, autoAlpha: 1 }, { xPercent: 390, duration: 1.45, ease: "power2.inOut" }, 1.65)
          .set(".ab-sweep", { autoAlpha: 0 }, 3.15)
          .from(".ab-pop", { scale: 0.38, rotation: -24, autoAlpha: 0, duration: 0.9, ease: "back.out(1.9)" }, 1.8)
          .from(".ab-plate", { y: 28, autoAlpha: 0, duration: 0.85, ease: "power3.out" }, 1.95);

        /* 3 ── Parallax inside the arch ── */
        gsap.fromTo(
          ".ab-parallax",
          { yPercent: -6 },
          {
            yPercent: 6,
            ease: "none",
            scrollTrigger: { trigger: sectionRef.current, start: "top bottom", end: "bottom top", scrub: 0.6 },
          },
        );

        /* 4 ── Copy reveal + counters ── */
        const copy = gsap.timeline({
          scrollTrigger: { trigger: ".ab-copy", start: "top 78%", once: true },
          defaults: { ease: "power3.out" },
        });
        copy
          .from(".ab-eyebrow", { y: 16, autoAlpha: 0, duration: 0.65 })
          .from(".ab-title-line", { yPercent: 115, duration: 1.05, stagger: 0.12, ease: "power4.out" }, 0.1)
          .fromTo(".ab-ink", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 1.45, ease: "power2.inOut" }, 0.48)
          .from(".ab-fade", { y: 22, autoAlpha: 0, duration: 0.8, stagger: 0.1 }, 0.78)
          .from(".ab-rule", { scaleX: 0, transformOrigin: "left center", duration: 0.9, stagger: 0.1, ease: "power2.inOut" }, 1.0);

        gsap.utils.toArray<HTMLElement>(".ab-count").forEach((el, i) => {
          const to = Number(el.dataset.to);
          const n = { v: 0 };
          el.textContent = "0";
          copy.to(
            n,
            {
              v: to,
              duration: 1.65,
              ease: "power2.out",
              onUpdate: () => {
                el.textContent = String(Math.round(n.v));
              },
            },
            1 + i * 0.1,
          );
        });

        return () => io?.disconnect();
      });

      /* 5 ── Desktop 3D tilt + pointer glare ── */
      mm.add(DESKTOP_TILT, () => {
        const stage = stageRef.current;
        if (!stage) return;

        const tilt = { x: 0, y: 0 };
        const apply = () => gsap.set(stage, { rotateX: tilt.x, rotateY: tilt.y, transformPerspective: 1250 });
        const rx = gsap.quickTo(tilt, "x", { duration: 0.75, ease: "power3.out", onUpdate: apply });
        const ry = gsap.quickTo(tilt, "y", { duration: 0.75, ease: "power3.out", onUpdate: apply });
        const gx = gsap.quickTo(".ab-glare", "xPercent", { duration: 0.6, ease: "power2.out" });
        const gy = gsap.quickTo(".ab-glare", "yPercent", { duration: 0.6, ease: "power2.out" });
        const go = gsap.quickTo(".ab-glare", "autoAlpha", { duration: 0.4 });

        let rect = stage.getBoundingClientRect();
        const enter = () => {
          rect = stage.getBoundingClientRect(); // measure once per hover, not on every move
          stage.style.willChange = "transform";
        };
        const move = (e: PointerEvent) => {
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          ry(nx * 9.5);
          rx(-ny * 7.5);
          gx(nx * 65);
          gy(ny * 65);
          go(0.45);
        };
        const leave = () => {
          rx(0);
          ry(0);
          go(0);
          stage.style.willChange = "";
        };

        stage.addEventListener("pointerenter", enter);
        stage.addEventListener("pointermove", move);
        stage.addEventListener("pointerleave", leave);
        return () => {
          stage.removeEventListener("pointerenter", enter);
          stage.removeEventListener("pointermove", move);
          stage.removeEventListener("pointerleave", leave);
        };
      });
    },
    { scope: sectionRef },
  );
}
