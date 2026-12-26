"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Scroll-snap carousel helper (phones / tablets).
 * `active` = the card closest to the centre of the track, updated at most once per frame.
 * On wide screens the track is a grid and never scrolls, so this does nothing there.
 */
export function useCarousel<T extends HTMLElement>() {
  const trackRef = useRef<T>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = track.getBoundingClientRect();
      const centre = box.left + box.width / 2;
      let best = 0;
      let bestDist = Infinity;
      Array.from(track.children).forEach((child, i) => {
        const r = child.getBoundingClientRect();
        const dist = Math.abs(r.left + r.width / 2 - centre);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      });
      setActive(best); // React skips the render when unchanged
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      track.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  /** Smoothly centres card `index` */
  const goTo = useCallback((index: number) => {
    const track = trackRef.current;
    const card = track?.children[index] as HTMLElement | undefined;
    if (!track || !card) return;
    const box = track.getBoundingClientRect();
    const r = card.getBoundingClientRect();
    track.scrollTo({ left: track.scrollLeft + (r.left - box.left) - (box.width - r.width) / 2, behavior: "smooth" });
  }, []);

  return { trackRef, active, goTo };
}
