"use client";

import { useEffect, useState } from "react";
import { DESKTOP_QUERY } from "./config";

/** true once the page is scrolled past `threshold`. Re-renders only when the value flips. */
export function useScrolled(threshold: number) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > threshold); // React bails out when unchanged
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [threshold]);
  return scrolled;
}

/** Runs `onMatch` whenever the viewport reaches desktop width */
export function useOnDesktop(onMatch: () => void) {
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => mq.matches && onMatch();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [onMatch]);
}

/** Shared with dialogs elsewhere on the site */
export { useScrollLock } from "@/hooks/useScrollLock";

/** Shared with the hero and other sections */
export { useScrollTo } from "@/hooks/useScrollTo";

/**
 * A service link for the page we're already on only changes the #hash, so the page
 * switches to that service and scrolls to it, instead of a full router navigation.
 * Returns true when it handled the click.
 */
export function handleSamePageHash(e: React.MouseEvent, href: string, pathname: string) {
  const [path, hash] = href.split("#");
  if (path !== pathname || !hash) return false;
  e.preventDefault();
  if (window.location.hash === `#${hash}`) window.dispatchEvent(new HashChangeEvent("hashchange"));
  else window.location.hash = hash;
  return true;
}
