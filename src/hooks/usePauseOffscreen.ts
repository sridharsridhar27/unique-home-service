"use client";

import { useEffect, type RefObject } from "react";

/**
 * Pauses every CSS animation inside `ref` while it is off-screen or the tab is hidden,
 * by toggling the `.anim-paused` class (see globals.css). No React re-renders involved.
 */
export function usePauseOffscreen(ref: RefObject<HTMLElement | null>, rootMargin = "100px") {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let inView = true;
    const apply = () => el.classList.toggle("anim-paused", !inView || document.visibilityState !== "visible");
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        apply();
      },
      { rootMargin },
    );
    io.observe(el);
    document.addEventListener("visibilitychange", apply);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", apply);
      el.classList.remove("anim-paused");
    };
  }, [ref, rootMargin]);
}
