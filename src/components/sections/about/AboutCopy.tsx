"use client";

import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { SITE, whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";
import { LEADS, STAT_ICONS, TOTAL_SERVICES } from "./data";

const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-sage-600/50 focus-visible:ring-offset-2";

/** Founder story, service pillars, stats and actions. `key={lang}` replays the reveal on language change. */
export default function AboutCopy() {
  const { t, lang } = useLanguage();
  const a = t.about;

  return (
    <div key={lang} className="ab-copy relative">
      <span className="ab-eyebrow inline-flex items-center gap-2 rounded-full bg-cream-50/95 px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 shadow-xs ring-1 ring-brand-500/12 backdrop-blur-xs ta:tracking-normal">
        <span aria-hidden className="size-1.5 rounded-full bg-sage-600 motion-safe:animate-pulse" />
        {a.eyebrow}
      </span>

      <h2
        id="about-title"
        className="mt-5 text-[clamp(1.9rem,8vw,3.6rem)] font-bold leading-[1.08] lg:mt-3 lg:text-[2.25rem] ta:text-[clamp(1.45rem,6vw,2.7rem)] ta:leading-[1.35] ta:lg:text-[1.75rem]"
      >
        {a.title.map((line, i) => (
          <span key={i} className="block overflow-hidden pb-1">
            <span className={cn("ab-title-line block", i === 1 && "text-sage-600")}>{line}</span>
          </span>
        ))}
      </h2>

      {/* Ink-stroke signature name */}
      <p className="relative mt-6 inline-block font-display text-[clamp(3.2rem,15vw,6rem)] font-extrabold leading-[1.18] tracking-tight lg:mt-2 lg:text-[3.5rem] ta:font-tamil ta:text-[clamp(2.4rem,11vw,4.4rem)] ta:leading-[1.45] ta:lg:text-[2.6rem]">
        <span aria-hidden className="text-transparent [-webkit-text-stroke:1.25px_rgb(62_122_92/0.44)]">
          {a.name}
        </span>
        <span className="ab-ink absolute inset-0 bg-gradient-to-r from-brand-500 via-sage-600 to-brand-400 bg-clip-text text-transparent">
          {a.name}
        </span>
      </p>

      <p className="ab-fade mt-2 text-sm font-semibold text-sage-600">
        {a.degree} · {a.role}
      </p>

      <p className="ab-fade mt-6 max-w-xl text-[15px] leading-relaxed text-ink-soft sm:text-base lg:mt-3 lg:text-[14.5px] ta:text-[14.5px] ta:leading-[1.9] ta:lg:text-[14px]">
        {a.bio}
      </p>

      {/* Service pillars */}
      <div className="ab-fade mt-6 flex flex-wrap items-center gap-2 lg:mt-4">
        <span className="mr-1 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft ta:text-[11.5px] ta:tracking-normal">
          {a.leads}
        </span>
        {LEADS.map(({ key, href, Icon }) => (
          <Link
            key={key}
            href={href}
            className={cn(
              "group flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-[13px] font-semibold text-ink shadow-soft ring-1 ring-brand-500/10 transition-all duration-200 hover:-translate-y-0.5 hover:bg-cream-50 hover:shadow-md hover:ring-brand-500/30 ta:text-[12px]",
              FOCUS,
            )}
          >
            <Icon aria-hidden className="size-3.5 text-sage-600 transition-transform duration-200 group-hover:scale-110" />
            {a.leadsItems[key]}
          </Link>
        ))}
      </div>

      {/* Stat grid: 2 × 2 on phones, 4 across from sm */}
      <dl className="ab-fade mt-7 grid grid-cols-2 overflow-hidden rounded-[22px] bg-white/82 shadow-[0_18px_40px_-18px_rgb(23_61_50/0.24)] ring-1 ring-brand-500/12 backdrop-blur-md sm:grid-cols-4 lg:mt-5">
        {a.stats.map((stat, i) => {
          const value = i === 1 ? TOTAL_SERVICES : stat.value;
          const Icon = STAT_ICONS[i];
          return (
            <div
              key={stat.label}
              className={cn(
                "group relative flex flex-col border-brand-500/10 px-4 py-4 transition-colors duration-300 hover:bg-cream-50/70 sm:px-5 lg:py-3",
                i % 2 === 1 && "border-l",
                i > 1 && "border-t sm:border-t-0",
                i === 2 && "sm:border-l",
              )}
            >
              <span aria-hidden className="ab-rule absolute left-4 top-0 h-[2.5px] w-8 rounded-full bg-gradient-to-r from-brand-500 to-sage-600 sm:left-5" />
              {Icon && <Icon aria-hidden className="size-4 text-sage-600 transition-transform duration-300 group-hover:scale-110" />}
              <dd className="mt-2 font-display text-[clamp(1.7rem,7vw,2.2rem)] font-extrabold leading-none tabular-nums text-ink lg:text-[1.75rem]">
                <span className="ab-count" data-to={value}>
                  {value}
                </span>
                <span className="text-sage-600">{stat.suffix}</span>
              </dd>
              <dt className="order-last mt-1.5 text-[12.5px] font-medium leading-tight text-ink-soft ta:text-[11.5px]">{stat.label}</dt>
            </div>
          );
        })}
      </dl>

      {/* Actions */}
      <div className="ab-fade mt-7 flex flex-wrap gap-3 lg:mt-5">
        <a
          href={whatsappLink(a.message)}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "group relative inline-flex h-12 items-center gap-2.5 overflow-hidden rounded-full bg-brand-500 px-6 text-sm font-bold text-cream-100 shadow-lg shadow-brand-500/25 transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-600 hover:shadow-xl hover:shadow-brand-500/30 ta:text-[13px]",
            FOCUS,
          )}
        >
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 -translate-x-full skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full"
          />
          <MessageCircle aria-hidden className="size-4.5" />
          {a.cta}
          <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-1">
            →
          </span>
        </a>
        <a
          href={`tel:${SITE.phone}`}
          className={cn(
            "inline-flex h-12 items-center gap-2 rounded-full bg-white/95 px-5 text-sm font-bold text-brand-500 shadow-soft ring-1 ring-brand-500/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-cream-50 hover:shadow-md hover:ring-brand-500/30 ta:text-[13px]",
            FOCUS,
          )}
        >
          <Phone aria-hidden className="size-4" />
          {t.actions.callNow}
        </a>
      </div>
    </div>
  );
}
