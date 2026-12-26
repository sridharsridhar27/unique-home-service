"use client";

import { Sparkles } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { TECH_SERVICE_IDS } from "@/lib/site";

/** Breadcrumb + page title */
export default function TechHero() {
  const { t } = useLanguage();
  const tx = t.tech;
  return (
    <>
      <Breadcrumb current={tx.eyebrow} className="tp-reveal" />
      <span className="tp-reveal mt-6 inline-flex items-center gap-2 rounded-full bg-canvas px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 ring-1 ring-brand-500/10 ta:tracking-normal">
        <Sparkles aria-hidden className="size-3.5" />
        {tx.eyebrow} · {String(TECH_SERVICE_IDS.length).padStart(2, "0")}
      </span>
      <h1 id="tech-title" className="mt-4 text-[clamp(2.1rem,9.4vw,4.75rem)] font-bold leading-[1.02] text-ink ta:text-[clamp(1.6rem,7vw,3.4rem)] ta:leading-[1.25]">
        <span className="tp-reveal block">{tx.title[0]}</span>
        <span className="tp-reveal block text-sage-600">{tx.title[1]}</span>
      </h1>
      <p className="tp-reveal mt-4 max-w-xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">{tx.subtitle}</p>
    </>
  );
}
