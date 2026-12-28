"use client";

import { useMemo, type CSSProperties, type ReactNode } from "react";
import { ArrowDown, ArrowUpRight, Check, Star } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { useScrollTo } from "@/hooks/useScrollTo";
import { GOOGLE_RATING, GOOGLE_REVIEWS_URL } from "@/lib/reviews";
import { whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * The subtitle with every service-area name (the footer's "We serve" list, so both stay in sync) picked out in bold green.
 * Works for Tamil too: a name followed by a case ending (கிருஷ்ணகிரியில்) highlights the name part.
 */
function withPlaces(text: string, places: readonly string[]): ReactNode {
  if (!places.length) return text;
  const escape = (p: string) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // longest first, so a name inside a longer one never wins
  const re = new RegExp(`(${[...places].sort((a, b) => b.length - a.length).map(escape).join("|")})`, "g");
  return text.split(re).map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-brand-500">
        {part}
      </strong>
    ) : (
      part
    )
  );
}

/** CSS entrance-animation delay (ms), read by .hero-fade / .hero-line in globals.css */
const delay = (ms: number) => ({ "--d": ms }) as CSSProperties;

const CTA =
  "flex h-12 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl px-2 text-[12px] font-bold outline-none transition-all hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-sage-600/50 focus-visible:ring-offset-2 active:scale-[0.98] min-[360px]:text-[13px] sm:h-13 sm:px-6 sm:text-base ta:text-[12.5px] ta:sm:text-sm";

/** Rating badge + headline (grid area "top"). `key={lang}` replays the entrance on language change. */
export function HeroHeadline() {
  const { t, lang } = useLanguage();
  return (
    <div className="hero-copy relative z-10 [grid-area:top] lg:self-end short:self-end">
      <div key={lang}>
        {/* rating badge → the business's reviews on Google */}
        <a
          href={GOOGLE_REVIEWS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="hero-fade group inline-flex items-center gap-2 rounded-full bg-cream-50/80 py-1 pl-1 pr-3 text-[12.5px] font-semibold text-ink shadow-soft outline-none ring-1 ring-brand-500/10 backdrop-blur transition-[box-shadow,background-color] hover:bg-white hover:ring-brand-500/25 focus-visible:ring-2 focus-visible:ring-sage-600/50 sm:text-[13px]"
          style={delay(250)}
        >
          <span className="flex items-center gap-1 rounded-full bg-brand-500 px-2 py-1 leading-none text-cream-100">
            <Star aria-hidden className="size-3.5 fill-cream-300 text-cream-300" />
            {GOOGLE_RATING.score}
          </span>
          {t.hero.badge}
          <ArrowUpRight
            aria-hidden
            className="size-3.5 text-sage-600 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
        </a>

        <h1
          id="hero-title"
          className={cn(
            "mt-4 font-bold tracking-tight text-ink sm:mt-5",
            "text-[clamp(1.6rem,7.8vw,3.5rem)] leading-[1.06]",
            "lg:text-[clamp(2.6rem,4.5vw,4.25rem)] lg:leading-[1.04]",
            "ta:text-[clamp(1.35rem,6.2vw,2.8rem)] ta:leading-[1.3] lg:ta:text-[clamp(2.1rem,3.6vw,3.4rem)]",
            "short:mt-3 short:text-[clamp(1.4rem,3.8vw,2.3rem)] short:ta:text-[clamp(1.15rem,3vw,1.9rem)]",
          )}
        >
          {t.hero.title.map((line, i) => (
            <span key={i} className="hero-line">
              <span className={cn(i === 1 && "text-sage-600")} style={delay(380 + i * 110)}>
                {line}
              </span>
            </span>
          ))}
        </h1>
      </div>
    </div>
  );
}

/** Subtitle + buttons + trust points (grid area "bottom") */
export function HeroDetails() {
  const { t, lang } = useLanguage();
  const subtitle = useMemo(() => withPlaces(t.hero.subtitle, t.footer.areaList), [t]);
  const scrollTo = useScrollTo();

  return (
    <div className="hero-copy relative z-10 [grid-area:bottom] lg:self-start short:self-start">
      <div key={lang}>
        <p
          className="hero-fade max-w-xl text-[14px] leading-relaxed text-ink-soft min-[360px]:text-[14.5px] sm:text-base lg:mt-5 lg:text-lg ta:text-[13px] ta:sm:text-[15px] short:mt-2 short:line-clamp-3 short:text-[13px]"
          style={delay(760)}
        >
          {subtitle}
        </p>

        <div className="hero-fade mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3 lg:mt-7 short:mt-3" style={delay(900)}>
          <a
            href={whatsappLink(t.info.whatsappMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(CTA, "bg-brand-500 text-cream-100 shadow-glow hover:bg-brand-600")}
          >
            <FaWhatsapp aria-hidden className="size-4 shrink-0 text-whatsapp sm:size-5" />
            {t.hero.ctaPrimary}
          </a>
          <a
            href="#services"
            onClick={(e) => {
              e.preventDefault();
              scrollTo("services");
            }}
            className={cn(CTA, "group bg-cream-50/70 text-ink ring-1 ring-brand-500/15 backdrop-blur hover:bg-cream-50")}
          >
            {t.hero.ctaSecondary}
            <ArrowDown aria-hidden className="size-4 shrink-0 transition-transform group-hover:translate-y-0.5" />
          </a>
        </div>

        <ul
          className="hero-fade mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[12px] font-medium text-ink-soft min-[360px]:text-[12.5px] sm:text-sm lg:mt-6 short:hidden"
          style={delay(1040)}
        >
          {t.hero.trust.map((item) => (
            <li key={item} className="flex items-center gap-1.5">
              <span aria-hidden className="flex size-4.5 items-center justify-center rounded-full bg-brand-400/45">
                <Check className="size-3 text-brand-500" strokeWidth={3} />
              </span>
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
