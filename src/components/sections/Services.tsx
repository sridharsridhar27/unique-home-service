"use client";

import Link from "next/link";
import { useRef, useState, type ComponentType, type ReactNode } from "react";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import HouseScene from "@/components/services/HouseScene";
import MiniWipe from "@/components/services/MiniWipe";
import { BUILD_ICON, EVENT_ICON, PEST_ICON, RENT_ICON, SERVICE_ICON, SHIFT_ICON } from "@/components/services/icons";
import { gsap, useGSAP } from "@/lib/gsap";
import { BUILD_IDS, BUILD_PATH, CLEANING_PATH, EVENT_IDS, EVENT_PATH, PEST_IDS, PEST_PATH, RENT_IDS, RENT_PATH, SERVICE_IDS, SHIFT_IDS, SHIFT_PATH, TECH_PATH, TECH_SERVICE_IDS, serviceAnchor } from "@/lib/site";
import { cn } from "@/lib/utils";

/*
 * Home page → Services overview.
 * Seven matching category cards — Cleaning · Technical · Shifting · Pest control · Construction · Rental · Events.
 * Each has a dark "stage" with a live preview of its page (photo wipe · scanner · moving truck · UV lens · blueprint
 * house · to-let street · event viewfinder), a gently scrolling strip of its services and one clear button. Wide screens:
 * 3 × 2 with Events as a full-width feature card below; laptops: 2 per row (Events full width); a carousel on phones.
 */

type Icon = ComponentType<{ className?: string }>;
type Category = {
  key: "cleaning" | "technical" | "shifting" | "pest" | "build" | "rent" | "event";
  /** a full-width feature card on laptops and wide screens */
  wide?: boolean;
  href: string;
  title: string;
  desc: string;
  cta: string;
  tag: string;
  links: { href: string; label: string; Icon: Icon }[];
  stage: ReactNode;
};

export default function Services() {
  const { t, lang } = useLanguage();
  const o = t.overview;
  const m = t.menu;
  const ref = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".ov-reveal", {
          y: 40,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          stagger: 0.1,
          scrollTrigger: { trigger: ref.current, start: "top 78%", once: true },
        });
      });
    },
    { scope: ref }
  );

  const cats: Category[] = [
    {
      key: "cleaning",
      href: CLEANING_PATH,
      title: m.cleaningTitle,
      desc: m.cleaningDesc,
      cta: o.cleaningCta,
      tag: m.featureTitle,
      links: SERVICE_IDS.map((id) => ({ href: `${CLEANING_PATH}#${serviceAnchor(id)}`, label: t.serviceNames[id], Icon: SERVICE_ICON[id] })),
      stage: <MiniWipe id="house" Scene={HouseScene} className="absolute inset-0" />,
    },
    {
      key: "technical",
      href: TECH_PATH,
      title: m.technicalTitle,
      desc: m.technicalDesc,
      cta: o.technicalCta,
      tag: o.technicalTag,
      links: TECH_SERVICE_IDS.map((id) => ({ href: `${TECH_PATH}#${id}`, label: t.serviceNames[id], Icon: SERVICE_ICON[id] })),
      stage: <ScanStage />,
    },
    {
      key: "shifting",
      href: SHIFT_PATH,
      title: m.shiftingTitle,
      desc: m.shiftingDesc,
      cta: o.shiftingCta,
      tag: o.shiftingTag,
      links: SHIFT_IDS.map((id) => ({ href: `${SHIFT_PATH}#${id}`, label: t.serviceNames[id], Icon: SHIFT_ICON[id] })),
      stage: <MoveStage />,
    },
    {
      key: "pest",
      href: PEST_PATH,
      title: m.pestTitle,
      desc: m.pestDesc,
      cta: o.pestCta,
      tag: o.pestTag,
      links: PEST_IDS.map((id) => ({ href: `${PEST_PATH}#${id}`, label: t.serviceNames[id], Icon: PEST_ICON[id] })),
      stage: <LensStage />,
    },
    {
      key: "build",
      href: BUILD_PATH,
      title: m.buildTitle,
      desc: m.buildDesc,
      cta: o.buildCta,
      tag: o.buildTag,
      links: BUILD_IDS.map((id) => ({ href: `${BUILD_PATH}#${id}`, label: t.serviceNames[id], Icon: BUILD_ICON[id] })),
      stage: <BlueprintStage />,
    },
    {
      key: "rent",
      href: RENT_PATH,
      title: m.rentTitle,
      desc: m.rentDesc,
      cta: o.rentCta,
      tag: o.rentTag,
      links: RENT_IDS.map((id) => ({ href: `${RENT_PATH}#${id}`, label: t.serviceNames[id], Icon: RENT_ICON[id] })),
      stage: <ToLetStage />,
    },
    {
      key: "event",
      href: EVENT_PATH,
      title: m.eventTitle,
      desc: m.eventDesc,
      cta: o.eventCta,
      tag: o.eventTag,
      links: EVENT_IDS.map((id) => ({ href: `${EVENT_PATH}#${id}`, label: t.serviceNames[id], Icon: EVENT_ICON[id] })),
      stage: <PartyStage labels={EVENT_IDS.map((id) => t.event.items[id].label)} />,
      wide: true,
    },
  ];

  // phones: which card the carousel is showing (for the dots)
  const onScroll = () => {
    const el = track.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    setActive(Math.round(el.scrollLeft / (first.offsetWidth + 16)));
  };
  const goTo = (i: number) => {
    const el = track.current;
    const card = el?.children[i] as HTMLElement | undefined;
    if (el && card) el.scrollTo({ left: card.offsetLeft - el.offsetLeft - 16, behavior: "smooth" });
  };

  return (
    <section ref={ref} id="services" aria-labelledby="services-title" className="relative isolate overflow-x-clip bg-cream-50 py-16 sm:py-24 lg:py-28">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-40 top-0 size-[420px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.7),transparent)] lg:size-[640px]" />
        <div className="absolute -right-48 bottom-0 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.3),transparent)] lg:size-[700px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 min-[360px]:px-5 sm:px-8">
        {/* ── Heading ── */}
        <div key={lang} className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-3xl">
            <span className="ov-reveal inline-flex items-center gap-2 rounded-full bg-canvas px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 ring-1 ring-brand-500/10 ta:tracking-normal">
              <Sparkles className="size-3.5" />
              {o.eyebrow}
            </span>
            <h2
              id="services-title"
              className="ov-reveal mt-4 text-[clamp(1.9rem,8.4vw,4rem)] font-bold leading-[1.04] text-ink lg:text-[3.4rem] ta:text-[clamp(1.5rem,6.4vw,3rem)] ta:leading-[1.3] ta:lg:text-[2.6rem]"
            >
              {o.title[0]} <span className="text-sage-600">{o.title[1]}</span>
            </h2>
            <p className="ov-reveal mt-4 max-w-xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">{o.subtitle}</p>
          </div>
          {/* total count */}
          <div className="ov-reveal hidden items-center gap-4 rounded-2xl bg-canvas px-5 py-4 ring-1 ring-brand-500/10 lg:flex">
            <span className="font-display text-[2.6rem] font-extrabold leading-none text-brand-500">
              {SERVICE_IDS.length + TECH_SERVICE_IDS.length + SHIFT_IDS.length + PEST_IDS.length + BUILD_IDS.length + RENT_IDS.length + EVENT_IDS.length}
            </span>
            <span className="text-[13px] font-semibold leading-tight text-ink-soft ta:text-[12px]">
              {o.count}
              <br />
              <span className="text-sage-600">{cats.length} {o.categories}</span>
            </span>
          </div>
        </div>

        {/* ── Cards: carousel on phones / tablets, 2 per row on laptops, 3 × 2 on wide screens ── */}
        <div
          ref={track}
          onScroll={onScroll}
          className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] min-[360px]:-mx-5 min-[360px]:px-5 sm:-mx-8 sm:mt-12 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-2 lg:gap-6 lg:overflow-visible xl:grid-cols-3 lg:px-0 lg:pb-0"
        >
          {cats.map((c, i) => (
            <CategoryCard key={c.key} c={c} n={i + 1} count={o.count} />
          ))}
        </div>

        {/* carousel dots (phones / tablets) */}
        <div className="mt-4 flex justify-center gap-2 lg:hidden">
          {cats.map((c, i) => (
            <button
              key={c.key}
              type="button"
              onClick={() => goTo(i)}
              aria-label={c.title}
              aria-current={i === active ? "true" : undefined}
              className={cn("h-2 rounded-full transition-all duration-300", i === active ? "w-7 bg-brand-500" : "w-2 bg-brand-500/25")}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── card ───────────────────────── */

function CategoryCard({ c, n, count }: { c: Category; n: number; count: string }) {
  const card = useRef<HTMLElement>(null);
  // soft light that follows the cursor (desktop)
  const onMove = (e: React.PointerEvent) => {
    const el = card.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  return (
    <article
      ref={card}
      onPointerMove={onMove}
      className={cn(
        "ov-reveal group/card relative flex w-[84vw] max-w-[400px] shrink-0 snap-center flex-col overflow-hidden rounded-[30px] bg-white p-2.5 shadow-soft ring-1 ring-brand-500/10 transition-[transform,box-shadow] duration-500 sm:w-[46vw] lg:w-auto lg:max-w-none lg:flex-row lg:hover:-translate-y-1.5 lg:hover:shadow-[0_30px_70px_-30px_rgb(23_61_50/0.45)] xl:flex-col",
        c.wide && "lg:col-span-2 xl:col-span-3 xl:flex-row"
      )}
    >
      {/* cursor light */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-500 group-hover/card:opacity-100"
        style={{ background: "radial-gradient(420px circle at var(--mx, 50%) var(--my, 0%), rgb(141 191 159 / 0.14), transparent 60%)" }}
      />

      {/* stage */}
      <Link href={c.href} aria-label={c.cta} className={cn(
          "relative block aspect-[4/3] shrink-0 overflow-hidden rounded-[22px] bg-brand-900 lg:aspect-auto lg:min-h-[330px] lg:w-[47%] xl:aspect-[4/3] xl:min-h-0 xl:w-auto",
          c.wide && "lg:w-[58%] xl:aspect-auto xl:min-h-[340px] xl:w-[62%]"
        )}>
        <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover/card:scale-[1.04]">{c.stage}</div>
        <span className="absolute left-3 top-3 z-[1] flex items-center gap-1.5 rounded-full bg-brand-900/70 px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-cream-100 ring-1 ring-cream-100/15 backdrop-blur-md ta:text-[10.5px] ta:tracking-normal">
          <Sparkles className="size-3.5 text-cream-300" />
          {c.tag}
        </span>
      </Link>

      {/* body */}
      <div className={cn("relative flex min-w-0 flex-1 flex-col px-3 pb-3 pt-5 sm:px-4 lg:pb-2 lg:pl-5 lg:pr-3 lg:pt-4 xl:px-4 xl:pb-3 xl:pt-5", c.wide && "xl:pb-2 xl:pl-6 xl:pr-4 xl:pt-5")}>
        <span aria-hidden className="pointer-events-none absolute right-4 top-3 font-display text-[64px] font-extrabold leading-none text-transparent [-webkit-text-stroke:1.25px_rgb(23_61_50/0.12)]">
          {String(n).padStart(2, "0")}
        </span>
        <span className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:tracking-normal">
          {String(c.links.length).padStart(2, "0")} {count}
        </span>
        <h3 className="mt-1 pr-16 text-[24px] font-bold leading-tight text-ink sm:text-[26px] ta:text-[19px] ta:leading-snug ta:sm:text-[21px]">
          <Link href={c.href} className="hover:text-brand-600">
            {c.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-[14px] leading-snug text-ink-soft ta:text-[12.5px] ta:leading-relaxed">{c.desc}</p>

        <Marquee links={c.links} />

        <div className="min-h-4 flex-1" />
        <Link
          href={c.href}
          className="group/cta flex items-center justify-between gap-3 rounded-2xl bg-brand-500 py-2 pl-5 pr-2 text-[14px] font-bold text-cream-100 shadow-glow transition-colors hover:bg-brand-600 ta:text-[13px]"
        >
          <span className="min-w-0 py-1 leading-tight">{c.cta}</span>
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-cream-100 text-brand-500 transition-transform duration-300 group-hover/cta:rotate-45">
            <ArrowUpRight className="size-4" />
          </span>
        </Link>
      </div>
    </article>
  );
}

/** a slowly scrolling strip of the category's services (pauses on hover; static with reduced motion) */
function Marquee({ links }: { links: Category["links"] }) {
  const row = (copy: boolean) =>
    links.map(({ href, label, Icon }) => (
      <Link
        key={`${copy}-${href}`}
        href={href}
        tabIndex={copy ? -1 : undefined}
        aria-hidden={copy || undefined}
        className="flex shrink-0 items-center gap-1.5 rounded-full bg-cream-50 px-3 py-1.5 text-[12.5px] font-semibold text-ink ring-1 ring-brand-500/10 transition-colors hover:bg-cream-200/70 ta:text-[11.5px]"
      >
        <Icon className="size-3.5 text-sage-600" />
        {label}
      </Link>
    ));
  return (
    <div className="group/mq -mx-1 mt-4 overflow-hidden py-1 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
      <div
        className="flex w-max gap-1.5 px-1 motion-safe:animate-[ov-marquee_var(--d)_linear_infinite] group-hover/mq:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:flex-wrap"
        style={{ "--d": `${links.length * 4.5}s` } as React.CSSProperties}
      >
        {row(false)}
        <span className="contents motion-reduce:hidden">{row(true)}</span>
      </div>
    </div>
  );
}

/* ───────────────────────── stages ───────────────────────── */

/** Technical: a scanner sweeps over the nine services, each lights up as it passes. */
function ScanStage() {
  return (
    <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,#2a5f4c,#0f2b23_75%)]">
      <div className="absolute inset-0 bg-[linear-gradient(rgb(141_191_159/0.08)_1px,transparent_1px),linear-gradient(90deg,rgb(141_191_159/0.08)_1px,transparent_1px)] bg-size-[22px_22px]" />
      <div className="absolute inset-[12%_10%_10%] grid grid-cols-3 grid-rows-3 gap-2 sm:gap-2.5">
        {TECH_SERVICE_IDS.map((id, i) => {
          const Icon = SERVICE_ICON[id];
          const row = Math.floor(i / 3);
          return (
            <div
              key={id}
              className="grid place-items-center rounded-xl bg-cream-100/[0.06] text-cream-300 ring-1 ring-cream-100/10 motion-safe:animate-[ov-hit_3.6s_ease-out_infinite]"
              style={{ animationDelay: `${0.55 + row * 1.0}s` }}
            >
              <Icon className="size-5 sm:size-6" />
            </div>
          );
        })}
      </div>
      {/* the scan line */}
      <div className="absolute inset-x-0 h-16 motion-safe:animate-[ov-scan_3.6s_linear_infinite] motion-reduce:hidden">
        <div className="absolute inset-x-0 bottom-0 h-full bg-gradient-to-b from-transparent to-cream-300/25" />
        <div className="absolute inset-x-0 bottom-0 h-0.5 bg-[#c8ffd9] shadow-[0_0_14px_2px_rgb(141_191_159/0.9)]" />
      </div>
    </div>
  );
}

/** Construction: a house drawn as a blueprint rises into the real thing behind a glowing build line. */
function BlueprintStage() {
  const house = (real: boolean) => (
    <svg viewBox="0 0 200 140" className="absolute inset-0 size-full" fill="none">
      <defs>
        <pattern id="ov-brick" width="12" height="6" patternUnits="userSpaceOnUse">
          <rect width="12" height="6" fill="#b85a3a" />
          <path d="M0 6H12M6 0V3M0 3H12M0 3V6M12 3V6" stroke="#8e4129" strokeWidth="0.6" />
        </pattern>
      </defs>
      {real ? (
        <>
          <rect x="40" y="62" width="120" height="68" fill="url(#ov-brick)" />
          <rect x="40" y="62" width="120" height="68" fill="#e8e2d4" opacity="0.92" />
          <path d="M30 64 100 20 170 64Z" fill="#173d32" />
          <path d="M30 64 100 20 170 64" stroke="#8dbf9f" strokeWidth="1.2" />
          <rect x="89" y="94" width="22" height="36" rx="1.5" fill="#7a4e33" />
          <circle cx="106" cy="113" r="1.3" fill="#d8c08a" />
          {[54, 124].map((x) => (
            <g key={x}>
              <rect x={x} y="76" width="22" height="18" fill="#c9ddd5" stroke="#ffffff" strokeWidth="1.6" />
              <path d={`M${x + 11} 76V94`} stroke="#ffffff" strokeWidth="1.2" />
            </g>
          ))}
          <rect x="34" y="130" width="132" height="4" fill="#b4b1a7" />
        </>
      ) : (
        <g stroke="#7fe3ff" strokeWidth="0.8" opacity="0.9">
          <rect x="40" y="62" width="120" height="68" />
          <path d="M30 64 100 20 170 64Z" />
          <rect x="89" y="94" width="22" height="36" />
          <rect x="54" y="76" width="22" height="18" />
          <rect x="124" y="76" width="22" height="18" />
          <path d="M40 137H160M40 134V140M160 134V140M33 62V130M30 62H36M30 130H36" strokeWidth="0.6" />
          <path d="M40 76H160M40 94H160M40 112H160" strokeDasharray="2 2" strokeWidth="0.4" opacity="0.6" />
        </g>
      )}
    </svg>
  );
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,#2a5f4c,#0f2b23_75%)]">
      <div className="absolute inset-0 bg-[linear-gradient(rgb(127_227_255/0.07)_1px,transparent_1px),linear-gradient(90deg,rgb(127_227_255/0.07)_1px,transparent_1px)] bg-size-[22px_22px]" />
      <div className="absolute inset-[14%_12%_6%]">
        {house(false)}
        <div className="absolute inset-0 [clip-path:inset(0_0_0_0)] motion-safe:animate-[ov-build_6s_ease-in-out_infinite]">{house(true)}</div>
        <div className="absolute inset-x-[10%] h-0.5 bg-[#ffd29a] shadow-[0_0_14px_3px_rgb(255_160_70/0.85)] [top:0%] [opacity:0] motion-safe:animate-[ov-build-line_6s_ease-in-out_infinite]" />
      </div>
    </div>
  );
}

/** Rental: an evening street; the windows of the right place light up, a key turns and the TO-LET board flips to a tick. */
function ToLetStage() {
  const wins = [0, 1, 2, 3, 4, 5, 6, 7, 8]; // 3 × 3 windows; 1, 4 and 8 are the shortlisted ones
  const picks = new Set([1, 4, 8]);
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,#2a5f4c,#0f2b23_75%)]">
      {/* neighbours */}
      <div className="absolute bottom-[16%] left-[4%] h-[42%] w-[22%] rounded-t-sm bg-[#1d4a3c]" />
      <div className="absolute bottom-[16%] right-[3%] h-[34%] w-[20%] rounded-t-sm bg-[#1d4a3c]" />
      {/* the building */}
      <div className="absolute bottom-[16%] left-[30%] h-[62%] w-[40%] rounded-t-md bg-[#e8e2d4] shadow-[0_18px_40px_-10px_rgb(0_0_0/0.5)]">
        <div className="absolute inset-x-0 top-0 h-[7%] rounded-t-md bg-[#c96f45]" />
        <div className="absolute inset-[14%_12%_30%] grid grid-cols-3 gap-[10%]">
          {wins.map((i) => (
            <span
              key={i}
              className={cn(
                "rounded-[2px] bg-[#3b4f48]",
                picks.has(i) && "motion-safe:animate-[ov-rent-win_6s_ease-in-out_infinite]"
              )}
              style={picks.has(i) ? { animationDelay: `${[...picks].indexOf(i) * 0.25}s` } : undefined}
            />
          ))}
        </div>
        {/* door, glowing once opened */}
        <div className="absolute bottom-0 left-1/2 h-[24%] w-[18%] -translate-x-1/2 rounded-t-[3px] bg-[#7a4e33] motion-safe:animate-[ov-rent-door_6s_ease-in-out_infinite]" />
        {/* key */}
        <svg viewBox="0 0 24 12" className="absolute bottom-[10%] left-[56%] w-[16%] opacity-0 motion-safe:animate-[ov-rent-key_6s_ease-in-out_infinite]">
          <circle cx="5" cy="6" r="4" fill="none" stroke="#f2c14e" strokeWidth="2" />
          <path d="M9 6H22M18 6V9M21 6V9" stroke="#f2c14e" strokeWidth="2" />
        </svg>
      </div>
      {/* the TO-LET board flips to a tick */}
      <div className="absolute bottom-[16%] right-[12%] h-[34%] w-[2%] bg-[#4a4a44]" />
      <div className="absolute bottom-[36%] right-[4%] h-[17%] w-[22%] [perspective:400px]">
        <div className="relative size-full [transform-style:preserve-3d] motion-safe:animate-[ov-rent-board_6s_ease-in-out_infinite]">
          <span className="absolute inset-0 grid place-items-center rounded-[3px] bg-white font-display text-[clamp(9px,2.4vw,15px)] font-extrabold tracking-wide text-[#c62828] ring-2 ring-inset ring-[#c62828] [backface-visibility:hidden]">
            TO-LET
          </span>
          <span className="absolute inset-0 grid place-items-center rounded-[3px] bg-[#173d32] ring-2 ring-inset ring-[#8dbf9f] [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <svg viewBox="0 0 24 24" className="h-[70%] text-[#8dbf9f]" fill="none" stroke="currentColor" strokeWidth="3">
              <path d="M5 12l5 5 9-10" />
            </svg>
          </span>
        </div>
      </div>
      {/* footpath */}
      <div className="absolute inset-x-0 bottom-0 h-[16%] bg-[#20463a]" />
      <div className="absolute inset-x-0 bottom-[16%] h-[2%] bg-[#b4b1a7]/70" />
    </div>
  );
}

/**
 * Events: a camera viewfinder cycles through the three occasions — Birthday, Wedding, Housewarming — with a
 * flash as each one is "shot". All coordinates are whole numbers so the server and browser HTML match exactly.
 */
const r0 = (v: number) => Math.round(v);
const twinkle = "motion-safe:animate-[ov-ev-twinkle_1.6s_ease-in-out_infinite]";

function BirthdayScene() {
  const flags = ["#e7b84a", "#ef9fb0", "#8dbf9f", "#f5efe0"];
  const balloons: [number, number, string][] = [
    [62, 96, "#ef9fb0"],
    [86, 80, "#e7b84a"],
    [48, 70, "#8dbf9f"],
    [338, 96, "#e7b84a"],
    [314, 80, "#ef9fb0"],
    [352, 70, "#f5efe0"],
  ];
  return (
    <>
      <path d="M14 36 Q200 70 386 36" stroke="#d8cfbd" strokeWidth="1.5" fill="none" />
      {Array.from({ length: 12 }, (_, i) => {
        const x = 30 + i * 31;
        const y = r0(38 + Math.sin((i / 11) * Math.PI) * 14);
        return <polygon key={i} points={`${x - 10},${y} ${x + 10},${y} ${x},${y + 20}`} fill={flags[i % 4]} />;
      })}
      <rect x="112" y="74" width="176" height="104" rx="6" fill="#123228" stroke="#e7b84a" strokeWidth="3" />
      <text x="200" y="116" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize="30" fill="#f0c468">
        Happy
      </text>
      <text x="200" y="152" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="26" fill="#e7b84a">
        BIRTHDAY
      </text>
      {balloons.map(([x, y, c], i) => (
        <g key={i}>
          <path d={`M${x} ${y + 18} Q${x + (x < 200 ? 8 : -8)} ${y + 60} ${x < 200 ? 74 : 326} 226`} stroke="#d8cfbd" strokeWidth="1" fill="none" />
          <ellipse cx={x} cy={y} rx="15" ry="18" fill={c} />
          <ellipse cx={x - 5} cy={y - 6} rx="4" ry="6" fill="#ffffff" opacity="0.35" />
        </g>
      ))}
      {/* cake */}
      <rect x="146" y="226" width="108" height="32" rx="3" fill="#f5efe0" />
      <rect x="170" y="202" width="60" height="24" rx="3" fill="#fbf6ec" />
      <rect x="181" y="186" width="38" height="16" rx="3" fill="#ef9fb0" />
      <rect x="170" y="212" width="60" height="4" fill="#e7b84a" />
      {[190, 200, 210].map((x, i) => (
        <g key={x}>
          <rect x={x - 1.5} y="176" width="3" height="10" fill={i === 1 ? "#8dbf9f" : "#f5efe0"} />
          <ellipse cx={x} cy="171" rx="3" ry="5" fill="#ffcf5a" className={twinkle} style={{ animationDelay: `${i * 300}ms`, transformOrigin: `${x}px 174px` }} />
        </g>
      ))}
    </>
  );
}

function WeddingScene() {
  const strands = [114, 126, 138, 262, 274, 286];
  return (
    <>
      {/* banana trees */}
      {[40, 360].map((x) => (
        <g key={x}>
          <rect x={x - 4} y="120" width="8" height="140" fill="#7e9b4a" />
          {[-50, -20, 20, 50].map((a) => (
            <ellipse key={a} cx={x + r0(Math.sin((a * Math.PI) / 180) * 26)} cy="116" rx="30" ry="7" fill="#4f9a3a" transform={`rotate(${a} ${x} 120)`} />
          ))}
        </g>
      ))}
      {/* backdrop with a gold mandala */}
      <rect x="104" y="72" width="192" height="168" fill="#7a1427" />
      <circle cx="200" cy="140" r="42" fill="none" stroke="#e7b84a" strokeWidth="2" />
      <circle cx="200" cy="140" r="26" fill="none" stroke="#e7b84a" strokeWidth="1.5" />
      <circle cx="200" cy="140" r="7" fill="#e7b84a" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <circle key={i} cx={r0(200 + Math.cos(a) * 34)} cy={r0(140 + Math.sin(a) * 34)} r="4" fill="#e7b84a" />;
      })}
      {/* pillars + canopy */}
      <rect x="92" y="66" width="10" height="194" fill="#f7efdc" />
      <rect x="298" y="66" width="10" height="194" fill="#f7efdc" />
      <path d="M84 70 Q200 22 316 70 Z" fill="#a3213a" />
      <path d="M84 70 Q200 22 316 70" stroke="#e7b84a" strokeWidth="3" fill="none" />
      {/* marigold + jasmine garland curtains */}
      {strands.map((x, k) =>
        Array.from({ length: 16 }, (_, i) => (
          <circle key={`${k}-${i}`} cx={x} cy={80 + i * 9} r="3.6" fill={Math.floor(i / 2) % 3 === 2 ? "#fff7e8" : i % 2 ? "#f6c343" : "#f28c28"} />
        ))
      )}
      {/* the couple's seats */}
      {[160, 240].map((x) => (
        <g key={x}>
          <path d={`M${x - 24} 196 Q${x} 150 ${x + 24} 196 Z`} fill="#e7b84a" />
          <rect x={x - 22} y="196" width="44" height="46" rx="4" fill="#a3213a" />
          <rect x={x - 22} y="214" width="44" height="5" fill="#c2263b" />
        </g>
      ))}
    </>
  );
}

function HousewarmingScene() {
  return (
    <>
      {/* house front */}
      <polygon points="118,112 200,52 282,112" fill="#c96f45" />
      <rect x="134" y="112" width="132" height="146" fill="#f5efe0" />
      <text x="200" y="146" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize="17" fill="#b9862a">
        Welcome Home
      </text>
      <rect x="180" y="166" width="40" height="92" rx="2" fill="#ffd98a" />
      <rect x="180" y="166" width="20" height="92" fill="#7a4e33" />
      {/* mango-leaf thoranam over the door */}
      <line x1="170" y1="160" x2="230" y2="160" stroke="#7a4e33" strokeWidth="2" />
      {Array.from({ length: 7 }, (_, i) => {
        const x = 174 + i * 9;
        return <polygon key={i} points={`${x - 4},160 ${x + 4},160 ${x},176`} fill="#3f7d2e" />;
      })}
      {/* marigold garlands down the door frame */}
      {[176, 224].map((x) => Array.from({ length: 10 }, (_, i) => <circle key={`${x}-${i}`} cx={x} cy={170 + i * 9} r="3.4" fill={i % 2 ? "#f6c343" : "#f28c28"} />))}
      {/* brass lamps */}
      {[110, 290].map((x, li) => (
        <g key={x}>
          <ellipse cx={x} cy="258" rx="14" ry="4" fill="#c9952e" />
          <rect x={x - 2} y="210" width="4" height="48" fill="#c9952e" />
          <path d={`M${x - 14} 210 Q${x} 220 ${x + 14} 210 Z`} fill="#c9952e" />
          {[-9, 0, 9].map((dx, i) => (
            <ellipse key={dx} cx={x + dx} cy="204" rx="2.5" ry="5" fill="#ffcf5a" className={twinkle} style={{ animationDelay: `${(li * 3 + i) * 200}ms`, transformOrigin: `${x + dx}px 208px` }} />
          ))}
        </g>
      ))}
    </>
  );
}

function PartyStage({ labels }: { labels: string[] }) {
  const scenes = [<BirthdayScene key="b" />, <WeddingScene key="w" />, <HousewarmingScene key="h" />];
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_50%_15%,#2a5f4c,#0f2b23_75%)]">
      {/* the floor runs the full width of the card */}
      <div className="absolute inset-x-0 bottom-0 h-[14%] bg-[#20463a]" />
      {/* the three occasions, one after another */}
      {scenes.map((scene, i) => (
        <div key={i} className="absolute inset-0 opacity-0 motion-safe:animate-[ov-ev-scene_12s_ease-in-out_infinite] motion-reduce:first:opacity-100" style={{ animationDelay: `${i * 4}s` }}>
          <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 size-full" fill="none">
            {/* kolam on the floor in front of every occasion */}
            <ellipse cx="200" cy="276" rx="64" ry="11" fill="none" stroke="#f5efe0" strokeWidth="1.5" strokeDasharray="3 4" opacity="0.6" />
            {scene}
          </svg>
          <span className="absolute bottom-[7%] left-[7%] rounded-full bg-cream-100/95 px-3 py-1 text-[11px] font-bold text-brand-500 shadow-soft ta:text-[10.5px] sm:text-[12px]">
            {labels[i]}
          </span>
        </div>
      ))}

      {/* viewfinder */}
      <div className="absolute inset-[6%] top-[16%]">
        {["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "bottom-0 left-0 border-b-2 border-l-2", "bottom-0 right-0 border-b-2 border-r-2"].map((c) => (
          <span key={c} className={`absolute size-5 border-white/80 sm:size-6 ${c}`} />
        ))}
        <span className="absolute right-2.5 top-2 flex items-center gap-1 text-[10px] font-bold tracking-[0.14em] text-white sm:text-[11px]">
          <span className="size-1.5 rounded-full bg-[#ff4d4d] motion-safe:animate-pulse" />
          REC
        </span>
      </div>

      {/* a flash each time the scene changes */}
      <div className="absolute inset-0 bg-white opacity-0 motion-safe:animate-[ov-ev-shot_4s_linear_infinite]" />
    </div>
  );
}

/** Pest control: a UV lens drifts over a dark wall; the pests hiding there light up inside it. */
function LensStage() {
  // where each pest hides on the wall (left %, top %, rotation)
  const spots: [number, number, number][] = [
    [20, 30, -20],
    [30, 44, 35],
    [72, 26, 10],
    [80, 38, -40],
    [62, 72, 60],
    [32, 72, -15],
  ];
  const pests = (glow: boolean) =>
    PEST_IDS.map((id, i) => {
      const Icon = PEST_ICON[id];
      const [x, y, r] = spots[i];
      return (
        <span key={id} className="absolute aspect-square w-[11%] -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%`, rotate: `${r}deg` }}>
          <Icon className={cn("size-full", glow ? "text-[#dcff7a] drop-shadow-[0_0_8px_rgb(185_255_74/0.9)]" : "text-cream-100/[0.08]")} />
        </span>
      );
    });
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,#2a5f4c,#0f2b23_75%)]">
      {/* wall tiles + skirting + a crack, as the eye sees them */}
      <div className="absolute inset-0 bg-[linear-gradient(rgb(141_191_159/0.07)_1px,transparent_1px),linear-gradient(90deg,rgb(141_191_159/0.07)_1px,transparent_1px)] bg-size-[34px_34px]" />
      <div className="absolute inset-x-0 bottom-[16%] h-[3%] bg-cream-100/10" />
      <svg viewBox="0 0 100 75" className="absolute inset-0 size-full" preserveAspectRatio="none">
        <path d="M58 63 L61 55 L59 48 L63 40" stroke="rgb(245 242 233 / 0.12)" strokeWidth="0.5" fill="none" />
      </svg>
      {pests(false)}
      {/* the lens: what's inside the circle is the UV view */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,#4b3190,#1d1238)] [clip-path:circle(19%_at_24%_36%)] motion-safe:animate-[ov-lens-clip_9s_ease-in-out_infinite]">
        <div className="absolute inset-0 bg-[linear-gradient(rgb(185_164_255/0.1)_1px,transparent_1px),linear-gradient(90deg,rgb(185_164_255/0.1)_1px,transparent_1px)] bg-size-[34px_34px]" />
        {pests(true)}
      </div>
      <div className="absolute aspect-square w-[33.6%] -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_0_2px_rgb(220_206_255/0.9),0_0_0_7px_rgb(220_206_255/0.12),0_0_28px_6px_rgb(120_80_230/0.45)] [left:24%] [top:36%] motion-safe:animate-[ov-lens-ring_9s_ease-in-out_infinite]" />
    </div>
  );
}

/** Shifting: the truck drives past a scrolling street of little houses. */
function MoveStage() {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_50%_10%,#2a5f4c,#0f2b23_75%)]">
      {/* moon-ish glow */}
      <div className="absolute right-[14%] top-[12%] size-10 rounded-full bg-cream-300/30 blur-md" />
      {/* street of houses (two copies scrolling) */}
      <div className="absolute inset-x-0 bottom-[30%] flex w-max motion-safe:animate-[ov-street_14s_linear_infinite]">
        <Street />
        <Street />
      </div>
      {/* road */}
      <div className="absolute inset-x-0 bottom-0 h-[30%] bg-[#0b221c]">
        <div className="absolute inset-x-0 top-[38%] h-[3px] bg-[repeating-linear-gradient(90deg,rgb(245_242_233/0.5)_0_22px,transparent_22px_44px)] bg-size-[44px_100%] motion-safe:animate-[ov-road_0.6s_linear_infinite]" />
      </div>
      {/* truck */}
      <div className="absolute bottom-[17%] left-1/2 w-[46%] -translate-x-1/2 motion-safe:animate-[ov-bob_0.5s_ease-in-out_infinite_alternate]">
        <TruckSvg />
      </div>
    </div>
  );
}

function Street() {
  // simple house silhouettes in sage tones
  const houses = [
    [0, 46, 38, "#3e7a5c"],
    [52, 60, 30, "#5e9676"],
    [96, 40, 44, "#2f6553"],
    [150, 54, 34, "#4d8a6a"],
    [214, 44, 40, "#3e7a5c"],
    [268, 62, 28, "#5e9676"],
  ] as const;
  return (
    <svg viewBox="0 0 340 80" className="h-[clamp(70px,22vw,96px)] w-auto shrink-0">
      {houses.map(([x, w, h, c], i) => (
        <g key={i} fill={c}>
          <rect x={x} y={80 - h} width={w} height={h} rx="2" />
          <polygon points={`${x - 3},${80 - h} ${x + w / 2},${80 - h - 16} ${x + w + 3},${80 - h}`} />
          <rect x={x + w * 0.2} y={80 - h + 8} width="8" height="8" rx="1" fill="#f5f2e9" opacity={i % 2 ? 0.55 : 0.85} />
          <rect x={x + w * 0.6} y={80 - h + 8} width="8" height="8" rx="1" fill="#f5f2e9" opacity={i % 2 ? 0.85 : 0.4} />
        </g>
      ))}
      {[30, 130, 250].map((x) => (
        <g key={x}>
          <rect x={x + 5} y="64" width="3" height="16" fill="#6b5236" />
          <circle cx={x + 6.5} cy="60" r="9" fill="#8dbf9f" opacity="0.8" />
        </g>
      ))}
    </svg>
  );
}

function TruckSvg() {
  return (
    <svg viewBox="0 0 200 104" className="w-full drop-shadow-[0_12px_18px_rgb(0_0_0/0.45)]">
      {/* cargo box */}
      <rect x="4" y="6" width="122" height="72" rx="7" fill="#f5f2e9" />
      <rect x="4" y="52" width="122" height="8" fill="#8dbf9f" />
      {/* boxes peeking through the window */}
      <rect x="16" y="16" width="98" height="30" rx="4" fill="#173d32" opacity="0.12" />
      <rect x="22" y="24" width="20" height="18" rx="2" fill="#caa271" />
      <rect x="46" y="20" width="24" height="22" rx="2" fill="#caa271" />
      <rect x="74" y="26" width="18" height="16" rx="2" fill="#caa271" />
      <rect x="96" y="22" width="12" height="20" rx="2" fill="#3e7a5c" />
      {/* cab */}
      <path d="M130 30 h34 a8 8 0 0 1 7 4 l22 30 a8 8 0 0 1 2 5 v9 H130 z" fill="#8dbf9f" />
      <path d="M140 38 h22 l16 22 h-38 z" fill="#0f2b23" opacity="0.75" />
      <rect x="190" y="68" width="6" height="5" rx="1" fill="#fff3c4" />
      {/* chassis + wheels */}
      <rect x="4" y="76" width="192" height="8" rx="3" fill="#0b221c" />
      {[36, 98, 168].map((cx) => (
        <g key={cx} className="origin-center motion-safe:animate-[ov-wheel_0.5s_linear_infinite]" style={{ transformBox: "fill-box" }}>
          <circle cx={cx} cy="86" r="14" fill="#141b18" />
          <circle cx={cx} cy="86" r="6" fill="#c7d9cb" />
          <rect x={cx - 1} y="74" width="2" height="24" fill="#141b18" opacity="0.6" />
        </g>
      ))}
    </svg>
  );
}
