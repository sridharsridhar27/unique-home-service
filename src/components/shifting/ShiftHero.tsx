"use client";

import { Sparkles } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { SHIFT_IDS } from "@/lib/site";

/** Breadcrumb + page title */
export default function ShiftHero() {
  const { t, lang } = useLanguage();
  const sx = t.shift;
  return (
    <section aria-labelledby="shift-title" className="relative isolate overflow-x-clip bg-cream-50 pb-10 sm:pb-14">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-20 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.8),transparent)] lg:size-[680px]" />
        <div className="absolute inset-0 bg-[radial-gradient(rgb(23_61_50/0.06)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_30%_10%,black,transparent_60%)]" />
      </div>

      <div key={lang} className="mx-auto max-w-7xl px-4 pt-24 min-[360px]:px-5 sm:px-8 sm:pt-32 lg:pt-36">
        <Breadcrumb current={sx.eyebrow} className="sp-reveal" />
        <span className="sp-reveal mt-6 inline-flex items-center gap-2 rounded-full bg-canvas px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 ring-1 ring-brand-500/10 ta:tracking-normal">
          <Sparkles aria-hidden className="size-3.5" />
          {sx.eyebrow} · {String(SHIFT_IDS.length).padStart(2, "0")}
        </span>
        <h1
          id="shift-title"
          className="mt-4 text-[clamp(2.1rem,9.4vw,4.75rem)] font-bold leading-[1.02] text-ink lg:text-[4rem] ta:text-[clamp(1.6rem,7vw,3.4rem)] ta:leading-[1.25] ta:lg:text-[2.9rem]"
        >
          <span className="sp-reveal block">{sx.title[0]}</span>
          <span className="sp-reveal block text-sage-600">{sx.title[1]}</span>
        </h1>
        <p className="sp-reveal mt-4 max-w-2xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">{sx.subtitle}</p>
      </div>
    </section>
  );
}
