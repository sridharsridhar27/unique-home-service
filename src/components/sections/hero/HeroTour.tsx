"use client";

import { memo, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { TOUR, TOUR_HOLD, stopDuration } from "@/components/three/tour";
import { cn } from "@/lib/utils";
import { CATEGORY_INFO, SERVICE_COLOR, SERVICE_ICONS, TOUR_CATEGORIES } from "./tourData";

type Props = {
  /** index into TOUR, −1 while the intro overview plays */
  step: number;
  /** true for a few seconds after the visitor taps something */
  hold: boolean;
  onGo: (index: number) => void;
};

const pad = (n: number) => String(n).padStart(2, "0");

const ROUND_BTN =
  "flex size-9 shrink-0 items-center justify-center rounded-full bg-cream-50/85 text-ink shadow-soft outline-none ring-1 ring-brand-500/10 backdrop-blur-md transition-transform focus-visible:ring-2 focus-visible:ring-sage-600/50 active:scale-95 min-[360px]:size-10";

/**
 * Overlay controls for the Smart Home Tour on the 3D scene:
 * category switch (top), featured-service chip with progress + arrows, and dots (bottom).
 */
function HeroTour({ step, hold, onGo }: Props) {
  const { t } = useLanguage();
  const started = step >= 0;
  const current = TOUR[Math.max(step, 0)];
  const category = current.category;
  const { stops } = CATEGORY_INFO[category];
  const position = stops.findIndex((s) => s.index === Math.max(step, 0));
  const Icon = SERVICE_ICONS[current.id];

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 z-10 transition-opacity duration-700",
        started ? "opacity-100" : "opacity-0",
      )}
    >
      {/* ── Category switch ── */}
      <div className="pointer-events-auto absolute left-1/2 top-1 -translate-x-1/2 lg:left-2 lg:top-3 lg:translate-x-0 short:left-2 short:top-1 short:translate-x-0">
        <div className="flex rounded-full bg-cream-50/85 p-1 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md">
          {TOUR_CATEGORIES.map((c) => {
            const active = c === category;
            return (
              <button
                key={c}
                type="button"
                onClick={() => onGo(CATEGORY_INFO[c].first)}
                aria-pressed={active}
                className={cn(
                  "flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-bold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sage-600/50 min-[360px]:px-3.5 min-[360px]:text-xs sm:h-9 sm:text-[13px] ta:text-[11px] min-[360px]:ta:text-[11.5px]",
                  active ? "bg-brand-500 text-cream-100" : "text-ink-soft hover:text-ink",
                )}
              >
                {t.tour[c]}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] leading-none",
                    active ? "bg-white/15 text-cream-100" : "bg-ink/5 text-ink-soft",
                  )}
                >
                  {CATEGORY_INFO[c].stops.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Featured service chip + arrows + dots ── */}
      <div className="absolute inset-x-0 bottom-1 flex flex-col items-center gap-1.5 px-2 min-[360px]:px-3 sm:bottom-3 sm:gap-2 short:bottom-0 short:gap-0.5">
        <div className="pointer-events-auto flex items-center gap-1.5 min-[360px]:gap-2">
          <button
            type="button"
            onClick={() => onGo(step - 1)}
            aria-label={t.tour.previous}
            className={cn(ROUND_BTN, "hover:-translate-x-0.5")}
          >
            <ChevronLeft aria-hidden className="size-5" />
          </button>

          <div
            // announce changes only when the visitor drives the tour, not on every auto tick
            aria-live={hold ? "polite" : "off"}
            aria-atomic="true"
            className="relative w-[min(21.5rem,calc(100vw-6.5rem))] overflow-hidden rounded-2xl bg-cream-50/90 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-md short:w-[min(18rem,44vw)]"
          >
            <div
              key={step}
              className="hero-chip-in flex items-center gap-2.5 py-2 pl-2 pr-3 min-[360px]:gap-3 min-[360px]:py-2.5 min-[360px]:pl-2.5 min-[360px]:pr-3.5"
              style={{ "--d": 0 } as CSSProperties}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-cream-100 min-[360px]:size-11">
                <Icon aria-hidden className="size-5 min-[360px]:size-[22px]" />
              </span>
              <span className="min-w-0">
                <span
                  className="line-clamp-2 block text-[15px] font-bold leading-tight min-[360px]:text-[16px] sm:text-[17.5px] ta:text-[14px] min-[360px]:ta:text-[15px] sm:ta:text-[16px]"
                  style={{ color: SERVICE_COLOR[current.id] }}
                >
                  {t.serviceNames[current.id]}
                </span>
                <span className="mt-1 block text-[12.5px] font-medium leading-tight text-ink-soft sm:text-[13.5px] ta:text-[12px] sm:ta:text-[12.5px]">
                  {t.tour[category]} · {pad(position + 1)} / {pad(stops.length)}
                </span>
              </span>
            </div>
            {/* time until the next service */}
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] bg-brand-500/10">
              {started && (
                <span
                  key={`${step}-${hold}`}
                  className="tour-progress block h-full bg-sage-600"
                  style={{ "--dur": `${hold ? TOUR_HOLD : stopDuration(step)}ms` } as CSSProperties}
                />
              )}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onGo(step + 1)}
            aria-label={t.tour.next}
            className={cn(ROUND_BTN, "hover:translate-x-0.5")}
          >
            <ChevronRight aria-hidden className="size-5" />
          </button>
        </div>

        {/* dots for the current category */}
        <div className="pointer-events-auto flex items-center gap-1 min-[360px]:gap-1.5 short:hidden">
          {stops.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onGo(s.index)}
              aria-label={`${t.tour.goTo} ${t.serviceNames[s.id]}`}
              aria-current={s.index === step ? "step" : undefined}
              className="group flex h-6 items-center rounded-full px-px outline-none focus-visible:ring-2 focus-visible:ring-sage-600/50"
            >
              <span
                className={cn(
                  "block h-1.5 rounded-full transition-all duration-500",
                  s.index === step ? "w-5 bg-brand-500" : "w-1.5 bg-ink/20 group-hover:bg-ink/40",
                )}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default memo(HeroTour);
