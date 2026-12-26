"use client";

import { useEffect } from "react";
import { useLenis } from "lenis/react";

/**
 * While `active`: stops smooth scroll, locks the page (without a scrollbar jump),
 * and calls `onEscape` on the Escape key.
 */
export function useScrollLock(active: boolean, onEscape: () => void) {
  const lenis = useLenis();
  useEffect(() => {
    if (!active) return;
    const { body, documentElement: root } = document;
    const gap = window.innerWidth - root.clientWidth; // desktop scrollbar width (0 on phones)
    lenis?.stop();
    body.style.overflow = "hidden";
    if (gap > 0) body.style.paddingRight = `${gap}px`;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onEscape();
    window.addEventListener("keydown", onKey);
    return () => {
      lenis?.start();
      body.style.overflow = "";
      body.style.paddingRight = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [active, lenis, onEscape]);
}
