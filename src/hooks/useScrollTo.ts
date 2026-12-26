"use client";

import { useCallback } from "react";
import { useLenis } from "lenis/react";
import type { ScrollTarget } from "@/lib/site";

/** Offset for in-page scrolling: fixed header height + breathing room */
export const SCROLL_OFFSET = -88;

/** Smooth-scrolls to a home-page section (or the top), using Lenis when available */
export function useScrollTo() {
  const lenis = useLenis();
  return useCallback(
    (target: ScrollTarget | "top") => {
      requestAnimationFrame(() => {
        if (lenis) {
          lenis.start();
          lenis.scrollTo(target === "top" ? 0 : `#${target}`, { offset: SCROLL_OFFSET, duration: 1.2 });
        } else if (target === "top") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          document.getElementById(target)?.scrollIntoView({ behavior: "smooth" });
        }
      });
    },
    [lenis],
  );
}
