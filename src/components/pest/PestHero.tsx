"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import SeoHeading from "@/components/services/shared/SeoHeading";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { PEST_IDS } from "@/lib/site";

/** Breadcrumb + page title */
export default function PestHero() {
  const { t, lang } = useLanguage();
  const px = t.pest;
  return (
    <section aria-labelledby="pest-title" className="relative isolate overflow-x-clip bg-cream-50 pb-8 sm:pb-12">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-20 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.8),transparent)] lg:size-[680px]" />
        <div className="absolute -right-32 top-24 size-[360px] rounded-full bg-[radial-gradient(closest-side,rgb(150_120_230/0.16),transparent)] lg:size-[520px]" />
        <div className="absolute inset-0 bg-[radial-gradient(rgb(23_61_50/0.06)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_30%_10%,black,transparent_60%)]" />
      </div>

      <div key={lang} className="mx-auto max-w-7xl px-4 pt-24 min-[360px]:px-5 sm:px-8 sm:pt-32 lg:pt-36">
        <Breadcrumb current={px.eyebrow} className="pc-reveal" />
        {/* the page's main heading for search ("Pest control in Tirupattur"), styled as the small badge */}
        <SeoHeading id="pest-title" text={px.seo.h1} count={PEST_IDS.length} className="pc-reveal" />
        {/* the big creative line (visual title) */}
        <p className="mt-4 font-display text-[clamp(2.1rem,9.4vw,4.75rem)] font-bold leading-[1.02] tracking-tight text-ink lg:text-[4rem] ta:text-[clamp(1.55rem,6.8vw,3.3rem)] ta:leading-[1.25] ta:lg:text-[2.8rem]">
          <span className="pc-reveal block">{px.title[0]}</span>
          <span className="pc-reveal block text-sage-600">{px.title[1]}</span>
        </p>
        <p className="pc-reveal mt-4 max-w-2xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">{px.subtitle}</p>
      </div>
    </section>
  );
}
