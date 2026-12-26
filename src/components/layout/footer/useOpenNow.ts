"use client";

import { useEffect, useState } from "react";
import { CLOSE_HOUR, OPEN_HOUR, SHOP_TIME_ZONE } from "./config";

const hourFmt = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: SHOP_TIME_ZONE });
const minSecFmt = new Intl.DateTimeFormat("en-GB", { minute: "numeric", second: "numeric", timeZone: SHOP_TIME_ZONE });
const yearFmt = new Intl.DateTimeFormat("en-GB", { year: "numeric", timeZone: SHOP_TIME_ZONE });

type OpenState = { open: boolean; year: number };

function read(now = new Date()): OpenState {
  const hour = Number(hourFmt.format(now));
  return { open: hour >= OPEN_HOUR && hour < CLOSE_HOUR, year: Number(yearFmt.format(now)) };
}

/**
 * Open / closed right now (India time) and the current year.
 * null until mounted, so the server HTML and the first browser render agree.
 * Re-checks only when the hour changes (open/closed can only flip on the hour)
 * and when the tab becomes visible again — no every-minute timer.
 */
export function useOpenNow() {
  const [state, setState] = useState<OpenState | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const now = new Date();
      const next = read(now);
      setState((prev) => (prev && prev.open === next.open && prev.year === next.year ? prev : next));
      // wait until the next full hour in the shop's time zone (+ a little slack)
      const parts = minSecFmt.formatToParts(now);
      const part = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
      const msToNextHour = (3600 - part("minute") * 60 - part("second")) * 1000 + 500;
      clearTimeout(timer);
      timer = setTimeout(tick, msToNextHour);
    };
    const onVisible = () => document.visibilityState === "visible" && tick();
    tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return state;
}
