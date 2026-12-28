"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import SeoHeading from "@/components/services/shared/SeoHeading";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { TECH_SERVICE_IDS } from "@/lib/site";

/** Breadcrumb + page title */
export default function TechHero() {
  const { t } = useLanguage();
  const tx = t.tech;
  return (
    <>
      <Breadcrumb current={tx.eyebrow} className="tp-reveal" />
      {/* the page's main heading for search ("AC, RO and appliance repair in Tirupattur"), styled as the small badge */}
      <SeoHeading id="tech-title" text={tx.seo.h1} count={TECH_SERVICE_IDS.length} className="tp-reveal" />
      {/* the big creative line (visual title) */}
      <p className="mt-4 font-display text-[clamp(2.1rem,9.4vw,4.75rem)] font-bold leading-[1.02] tracking-tight text-ink ta:text-[clamp(1.6rem,7vw,3.4rem)] ta:leading-[1.25]">
        <span className="tp-reveal block">{tx.title[0]}</span>
        <span className="tp-reveal block text-sage-600">{tx.title[1]}</span>
      </p>
      <p className="tp-reveal mt-4 max-w-xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">{tx.subtitle}</p>
    </>
  );
}
