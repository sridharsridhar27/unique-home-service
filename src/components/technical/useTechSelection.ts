"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLenis } from "lenis/react";
import { TECH_SERVICE_IDS } from "@/lib/site";
import type { TechId } from "./config";

const DEFAULT: TechId = "acRo";
const HEADER_OFFSET = 96; // fixed navbar + breathing room
const PHONE = "(max-width: 1023px)";

export const isTechId = (v: string): v is TechId => (TECH_SERVICE_IDS as readonly string[]).includes(v);

/* the URL hash (#cctv, #laptop …) chooses the service, so menu links open the right one */
const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const readHash = () => window.location.hash.slice(1);
const serverHash = () => "";

/**
 * Which service + which "common problem" is shown, and when the repair story replays.
 *  • #hash on arrival or from a menu link picks the service and scrolls to the bay
 *  • tapping a service updates the hash (replaceState, no history spam)
 *  • a problem belongs to one service; switching service clears it
 */
export function useTechSelection() {
  const hash = useSyncExternalStore(subscribeHash, readHash, serverHash);
  const [picked, setPicked] = useState<TechId | null>(null);
  const id: TechId = picked ?? (isTechId(hash) ? hash : DEFAULT);

  const [problemState, setProblemState] = useState<{ id: TechId; index: number } | null>(null);
  const problem = problemState?.id === id ? problemState.index : null;
  const [replay, setReplay] = useState(0);

  const bayRef = useRef<HTMLDivElement>(null);
  const lenis = useLenis();

  /** brings the 3D bay into view just below the navbar */
  const scrollToBay = useCallback(() => {
    const el = bayRef.current;
    if (!el) return;
    // layout position (ignores the intro slide-in transform that may still be running)
    let y = 0;
    for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
    const top = y - HEADER_OFFSET;
    if (lenis) lenis.scrollTo(top, { duration: 1.2 });
    else window.scrollTo({ top, behavior: "smooth" });
  }, [lenis]);

  // opened from a link like /services/technical#cctv → go straight to the bay (once)
  const arrived = useRef(false);
  useEffect(() => {
    if (arrived.current || !isTechId(readHash())) return;
    const timer = setTimeout(() => {
      arrived.current = true;
      scrollToBay();
    }, 350);
    return () => clearTimeout(timer);
  }, [scrollToBay]);

  // a menu link chosen while already on this page wins over the last tapped service
  useEffect(() => {
    const onHash = () => {
      setPicked(null);
      setReplay((r) => r + 1);
      if (isTechId(readHash())) scrollToBay();
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [scrollToBay]);

  const chooseService = useCallback(
    (next: TechId) => {
      if (next === id) return;
      setPicked(next);
      setReplay((r) => r + 1);
      window.history.replaceState(null, "", `#${next}`);
      if (window.matchMedia(PHONE).matches) bayRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    [id],
  );

  const toggleProblem = useCallback(
    (index: number) => {
      setProblemState(problem === index ? null : { id, index });
      setReplay((r) => r + 1);
    },
    [id, problem],
  );

  return { id, problem, replay, bayRef, chooseService, toggleProblem };
}
