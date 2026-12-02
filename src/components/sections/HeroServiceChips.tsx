"use client";

import { useEffect, useState, type ComponentType, type CSSProperties } from "react";
import { Bath, Droplets, House, Sprout, Truck, Waves, type LucideProps } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { SERVICE_IDS, type ServiceId } from "@/lib/site";
import { cn } from "@/lib/utils";

export const SERVICE_ICONS: Record<ServiceId, ComponentType<LucideProps>> = {
  house: House,
  bathroom: Bath,
  garden: Sprout,
  waterTank: Droplets,
  sump: Waves,
  septic: Truck,
};

const INTERVAL = 3000; // ms each group of 3 stays on screen
const OUT_MS = 380; // exit animation length
const PER_GROUP = 3;
const GROUPS = Math.ceil(SERVICE_IDS.length / PER_GROUP); // 6 services → 2 groups

/** Chip spots around the 3D home — kept in the open space so they never cover the house */
const SLOTS = [
  "left-4 top-[2%] sm:left-2 lg:left-0 lg:top-[10%]",
  "right-4 top-[2%] sm:right-2 sm:top-[16%] lg:right-0 lg:top-[22%]",
  "bottom-0 left-1/2 -translate-x-1/2 sm:bottom-[3%] sm:left-[14%] sm:translate-x-0 lg:bottom-[9%]",
];

const d = (ms: number) => ({ "--d": ms }) as CSSProperties;

/**
 * Shows 3 of the 6 services at a time on the 3D scene and swaps to the
 * next 3 every 3 seconds (out → in, staggered). Pauses while off-screen.
 */
export default function HeroServiceChips({ active }: { active: boolean }) {
  const { t } = useLanguage();
  const [group, setGroup] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [intro, setIntro] = useState(true); // first group waits for the page intro

  useEffect(() => {
    if (!active) return;
    let swapTimer: ReturnType<typeof setTimeout>;
    let outTimer: ReturnType<typeof setTimeout>;

    const schedule = (delay: number) => {
      swapTimer = setTimeout(() => {
        setLeaving(true);
        outTimer = setTimeout(() => {
          setIntro(false);
          setGroup((g) => (g + 1) % GROUPS);
          setLeaving(false);
          schedule(INTERVAL);
        }, OUT_MS);
      }, delay);
    };

    // first group waits for the page intro (~1.4s) before its 3 seconds start
    schedule(intro ? INTERVAL + 1400 : INTERVAL);
    return () => {
      clearTimeout(swapTimer);
      clearTimeout(outTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart only when visibility changes
  }, [active]);

  const ids = SERVICE_IDS.slice(group * PER_GROUP, group * PER_GROUP + PER_GROUP);

  return (
    <>
      {ids.map((id, i) => {
        const Icon = SERVICE_ICONS[id];
        const inDelay = intro ? 1400 + i * 150 : i * 110;
        return (
          <div key={i} className={cn("pointer-events-none absolute z-10", SLOTS[i])}>
            <div className="hero-chip-float" style={d(i * -1700)}>
              <div
                key={id}
                className={cn(
                  "flex items-center gap-2 whitespace-nowrap rounded-2xl bg-cream-50/90 py-1.5 pl-1.5 pr-3 text-xs font-semibold text-ink shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md sm:text-[13px] ta:text-[11.5px] ta:sm:text-xs",
                  leaving ? "hero-chip-out" : "hero-chip-in"
                )}
                style={d(leaving ? i * 70 : inDelay)}
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-cream-100">
                  <Icon className="size-4" />
                </span>
                {t.serviceNames[id]}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}
