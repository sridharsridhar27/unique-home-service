"use client";

import { memo } from "react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { EVENT_PART_ICON } from "@/components/services/icons";
import { cn } from "@/lib/utils";
import { PARTS } from "./parts";

/** The four services behind every event; tapping one plays that step on the stage */
function EventParts({ current, onPick }: { current: number; onPick: (i: number) => void }) {
  const { t } = useLanguage();
  const ex = t.event;
  return (
    <section aria-labelledby="ev-parts" className="bg-cream-50 pb-16 sm:pb-24">
      <div className="mx-auto max-w-6xl px-4 min-[360px]:px-5 sm:px-8">
        <h2 id="ev-parts" className="text-[22px] font-bold leading-tight text-ink sm:text-[28px] ta:text-[19px] ta:sm:text-[23px]">
          {ex.servicesTitle}
        </h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {PARTS.map((p, i) => {
            const Icon = EVENT_PART_ICON[p];
            const on = i === current;
            return (
              <li key={p}>
                <button
                  type="button"
                  onClick={() => onPick(i)}
                  aria-current={on ? "step" : undefined}
                  className={cn(
                    "flex h-full w-full flex-col items-start rounded-[22px] bg-white p-5 text-left shadow-soft outline-none ring-1 transition-all hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-sage-600/60 motion-reduce:hover:translate-y-0",
                    on ? "ring-2 ring-sage-600" : "ring-brand-500/10",
                  )}
                >
                  <span className="flex w-full items-center justify-between">
                    <span aria-hidden className={cn("grid size-10 place-items-center rounded-xl transition-colors", on ? "bg-brand-500 text-cream-100" : "bg-cream-200 text-brand-500")}>
                      <Icon className="size-5" />
                    </span>
                    <span aria-hidden className="font-display text-[13px] font-extrabold text-sage-600">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </span>
                  <span className="mt-4 text-[16.5px] font-bold leading-tight text-ink ta:text-[14.5px]">{ex.services[p].title}</span>
                  <span className="mt-1.5 text-[13.5px] leading-snug text-ink-soft ta:text-[12.5px]">{ex.services[p].text}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export default memo(EventParts);
