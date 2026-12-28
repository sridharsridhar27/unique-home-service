"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import SeoHeading from "@/components/services/shared/SeoHeading";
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
        {/* the page's main heading for search ("Packers and movers in Tirupattur"), styled as the small badge */}
        <SeoHeading id="shift-title" text={sx.seo.h1} count={SHIFT_IDS.length} className="sp-reveal" />
        {/* the big creative line (visual title) */}
        <p className="mt-4 font-display text-[clamp(2.1rem,9.4vw,4.75rem)] font-bold leading-[1.02] tracking-tight text-ink lg:text-[4rem] ta:text-[clamp(1.6rem,7vw,3.4rem)] ta:leading-[1.25] ta:lg:text-[2.9rem]">
          <span className="sp-reveal block">{sx.title[0]}</span>
          <span className="sp-reveal block text-sage-600">{sx.title[1]}</span>
        </p>
        <p className="sp-reveal mt-4 max-w-2xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">{sx.subtitle}</p>
      </div>
    </section>
  );
}
