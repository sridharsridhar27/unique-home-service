"use client";

import { memo, useEffect, useRef } from "react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { SERVICE_ICON } from "@/components/services/icons";
import { TECH_SERVICE_IDS } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { TechId } from "./config";

const pad = (n: number) => String(n).padStart(2, "0");

/** Service list: a swipe strip on phones / tablets, a sticky column on desktop */
function ServicePicker({ active, onChoose }: { active: TechId; onChoose: (id: TechId) => void }) {
  const { t } = useLanguage();
  const listRef = useRef<HTMLUListElement>(null);

  // keep the active service visible in the phone strip
  useEffect(() => {
    const el = listRef.current;
    const on = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && on && el.scrollWidth > el.clientWidth) el.scrollTo({ left: on.offsetLeft - 16, behavior: "smooth" });
  }, [active]);

  return (
    <ul
      ref={listRef}
      aria-label={t.tech.eyebrow}
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] min-[360px]:-mx-5 min-[360px]:px-5 sm:mx-0 sm:px-0 lg:sticky lg:top-28 lg:flex-col lg:self-start lg:overflow-visible [&::-webkit-scrollbar]:hidden"
    >
      {TECH_SERVICE_IDS.map((sid, i) => {
        const Icon = SERVICE_ICON[sid];
        const on = sid === active;
        return (
          <li key={sid} className="shrink-0">
            <button
              type="button"
              onClick={() => onChoose(sid)}
              aria-pressed={on}
              className={cn(
                "flex h-11 w-full items-center gap-2.5 rounded-2xl pl-1.5 pr-4 text-left text-[13px] font-semibold outline-none transition-all focus-visible:ring-2 focus-visible:ring-sage-600/50 focus-visible:ring-offset-2 lg:h-12 ta:text-[12px]",
                on ? "bg-brand-500 text-cream-100 shadow-glow" : "bg-canvas text-ink ring-1 ring-brand-500/10 hover:bg-cream-200/60 active:scale-[0.98]",
              )}
            >
              <span aria-hidden className={cn("grid size-8 shrink-0 place-items-center rounded-xl", on ? "bg-cream-300/20 text-cream-300" : "bg-cream-200/60 text-brand-500")}>
                <Icon className="size-4" />
              </span>
              <span aria-hidden className="font-display text-[11px] opacity-60">
                {pad(i + 1)}
              </span>
              <span className="whitespace-nowrap">{t.serviceNames[sid]}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default memo(ServicePicker);
