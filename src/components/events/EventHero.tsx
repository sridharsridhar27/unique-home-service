"use client";

import { Sparkles } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { EVENT_IDS } from "@/lib/site";

/** Breadcrumb + page title */
export default function EventHero() {
  const { t, lang } = useLanguage();
  const ex = t.event;
  return (
    <section aria-labelledby="event-title" className="relative isolate overflow-x-clip bg-cream-50 pb-8 sm:pb-12">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-20 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.8),transparent)] lg:size-[680px]" />
        <div className="absolute -right-32 top-24 size-[360px] rounded-full bg-[radial-gradient(closest-side,rgb(127_227_255/0.14),transparent)] lg:size-[520px]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgb(23_61_50/0.05)_1px,transparent_1px),linear-gradient(90deg,rgb(23_61_50/0.05)_1px,transparent_1px)] bg-size-[28px_28px] mask-[radial-gradient(ellipse_at_30%_10%,black,transparent_60%)]" />
      </div>

      <div key={lang} className="mx-auto max-w-7xl px-4 pt-24 min-[360px]:px-5 sm:px-8 sm:pt-32 lg:pt-36">
        <Breadcrumb current={ex.eyebrow} className="ev-reveal" />
        <span className="ev-reveal mt-6 inline-flex items-center gap-2 rounded-full bg-canvas px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 ring-1 ring-brand-500/10 ta:tracking-normal">
          <Sparkles aria-hidden className="size-3.5" />
          {ex.eyebrow} · {String(EVENT_IDS.length).padStart(2, "0")}
        </span>
        <h1
          id="event-title"
          className="mt-4 text-[clamp(2.1rem,9.4vw,4.75rem)] font-bold leading-[1.02] text-ink lg:text-[4rem] ta:text-[clamp(1.55rem,6.8vw,3.3rem)] ta:leading-[1.25] ta:lg:text-[2.8rem]"
        >
          <span className="ev-reveal block">{ex.title[0]}</span>
          <span className="ev-reveal block text-sage-600">{ex.title[1]}</span>
        </h1>
        <p className="ev-reveal mt-4 max-w-2xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">{ex.subtitle}</p>
      </div>
    </section>
  );
}
