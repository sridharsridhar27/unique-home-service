"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * true while the element is near the viewport AND the browser tab is visible.
 * Used to pause animation loops (3D, timers, GSAP) that nobody can see.
 */
export function useInView(ref: RefObject<Element | null>, rootMargin = "0px", initial = true) {
  const [intersecting, setIntersecting] = useState(initial);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setIntersecting(entry.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);

  useEffect(() => {
    const onChange = () => setPageVisible(document.visibilityState === "visible");
    onChange();
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  return intersecting && pageVisible;
}
