"use client";

import { Sparkles } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { SERVICE_ICON } from "@/components/services/icons";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { SERVICE_IDS, serviceAnchor } from "@/lib/site";

const pad = (n: number) => String(n).padStart(2, "0");

/** Breadcrumb, page title and a row of chips that jump to each service card */
export default function CleaningHero() {
  const { t, lang } = useLanguage();
  const s = t.services;

  return (
    <section aria-labelledby="cleaning-title" className="relative isolate overflow-x-clip bg-cream-50 pb-4 sm:pb-8">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 -top-20 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.8),transparent)] lg:size-[680px]" />
        <div className="absolute -right-48 top-[20%] size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.35),transparent)] lg:size-[720px]" />
        <div className="absolute inset-0 bg-[radial-gradient(rgb(23_61_50/0.06)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_30%_20%,black,transparent_70%)]" />
      </div>

      <div key={lang} className="mx-auto max-w-7xl px-4 pt-24 min-[360px]:px-5 sm:px-8 sm:pt-32 lg:pt-36">
        <Breadcrumb current={t.menu.cleaningTitle} className="cp-reveal" />

        <span className="cp-reveal mt-6 inline-flex items-center gap-2 rounded-full bg-canvas px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 ring-1 ring-brand-500/10 ta:tracking-normal">
          <Sparkles aria-hidden className="size-3.5" />
          {s.eyebrow} · {pad(SERVICE_IDS.length)}
        </span>
        <h1
          id="cleaning-title"
          className="mt-4 text-[clamp(2.2rem,10vw,5rem)] font-bold leading-[1] text-ink ta:text-[clamp(1.7rem,7.6vw,3.6rem)] ta:leading-[1.25]"
        >
          <span className="cp-reveal block">{s.title[0]}</span>
          <span className="cp-reveal block text-sage-600">{s.title[1]}</span>
        </h1>
        <p className="cp-reveal mt-4 max-w-xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">{s.subtitle}</p>

        {/* jump to a service — swipe row on phones, wraps from sm */}
        <nav aria-label={s.eyebrow} className="cp-reveal -mx-4 mt-6 min-[360px]:-mx-5 sm:mx-0">
          <ul className="flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] min-[360px]:px-5 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
            {SERVICE_IDS.map((id, i) => {
              const Icon = SERVICE_ICON[id];
              return (
                <li key={id} className="shrink-0">
                  <a
                    href={`#${serviceAnchor(id)}`}
                    className="flex h-10 items-center gap-2 rounded-full bg-brand-500 pl-1.5 pr-4 text-[13px] font-semibold text-cream-100 shadow-glow outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-sage-600/50 focus-visible:ring-offset-2 ta:text-[12px]"
                  >
                    <span aria-hidden className="grid size-7 place-items-center rounded-full bg-cream-300/25">
                      <Icon className="size-3.5" />
                    </span>
                    <span aria-hidden className="font-display text-[11px] opacity-60">
                      {pad(i + 1)}
                    </span>
                    {t.serviceNames[id]}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </section>
  );
}
