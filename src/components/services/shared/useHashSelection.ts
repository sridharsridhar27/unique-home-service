"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLenis } from "lenis/react";

/* the URL hash (#termite, #goods, #masonry …) chooses what a service page shows */
const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const readHash = () => window.location.hash.slice(1);
const serverHash = () => "";

type Options<T extends string> = {
  ids: readonly T[];
  fallback: T;
  /** restart the story when the choice changes */
  onRestart: () => void;
  /** px kept clear above the stage when scrolling to it (fixed navbar + breathing room) */
  headerOffset: number;
};

/**
 * Which item a 3D service page is showing, kept in sync with the URL hash so menu links work.
 *  • #hash on arrival or from a menu link picks it and scrolls to the stage
 *  • choosing in the page updates the hash with replaceState (no history spam) and restarts
 */
export function useHashSelection<T extends string>({ ids, fallback, onRestart, headerOffset }: Options<T>) {
  const isId = useCallback((v: string): v is T => (ids as readonly string[]).includes(v), [ids]);
  const hash = useSyncExternalStore(subscribeHash, readHash, serverHash);
  const [picked, setPicked] = useState<T | null>(null);
  const selected: T = picked ?? (isId(hash) ? hash : fallback);

  const stageRef = useRef<HTMLDivElement>(null);
  const lenis = useLenis();

  const scrollToStage = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - headerOffset;
    if (lenis) lenis.scrollTo(top, { duration: 1.2 });
    else window.scrollTo({ top, behavior: "smooth" });
  }, [lenis, headerOffset]);

  // opened from a link with a #hash → go straight to the animation (once)
  const arrived = useRef(false);
  useEffect(() => {
    if (arrived.current || !isId(readHash())) return;
    const timer = setTimeout(() => {
      arrived.current = true;
      scrollToStage();
    }, 350);
    return () => clearTimeout(timer);
  }, [scrollToStage, isId]);

  // a menu link chosen while already on this page
  useEffect(() => {
    const onHash = () => {
      setPicked(null);
      onRestart();
      if (isId(readHash())) scrollToStage();
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [scrollToStage, onRestart, isId]);

  const choose = useCallback(
    (next: T) => {
      if (next === selected) return;
      setPicked(next);
      onRestart();
      window.history.replaceState(null, "", `#${next}`);
    },
    [selected, onRestart],
  );

  return { selected, stageRef, choose, scrollToStage };
}
