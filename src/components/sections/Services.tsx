"use client";

import Link from "next/link";
import { useRef, useState, type ComponentType, type ReactNode } from "react";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import HouseScene from "@/components/services/HouseScene";
import MiniWipe from "@/components/services/MiniWipe";
import { BUILD_ICON, PEST_ICON, SERVICE_ICON, SHIFT_ICON } from "@/components/services/icons";
import { gsap, useGSAP } from "@/lib/gsap";
import { BUILD_IDS, BUILD_PATH, CLEANING_PATH, PEST_IDS, PEST_PATH, SERVICE_IDS, SHIFT_IDS, SHIFT_PATH, TECH_PATH, TECH_SERVICE_IDS, serviceAnchor } from "@/lib/site";
import { cn } from "@/lib/utils";

/*
 * Home page → Services overview.
 * Five matching category cards — Cleaning · Technical · Shifting · Pest control · Construction. Each has a dark
 * "stage" with a live preview of its page (photo wipe · scanner · moving truck · UV lens · blueprint house), a gently
 * scrolling strip of its services and one clear button. On desktop: 2 × 2, then Construction as a full-width feature
 * card; a swipeable carousel on phones.
 */

type Icon = ComponentType<{ className?: string }>;
type Category = {
  key: "cleaning" | "technical" | "shifting" | "pest" | "build";
  /** a full-width feature card on desktop */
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
              {SERVICE_IDS.length + TECH_SERVICE_IDS.length + SHIFT_IDS.length + PEST_IDS.length + BUILD_IDS.length}
            </span>
            <span className="text-[13px] font-semibold leading-tight text-ink-soft ta:text-[12px]">
              {o.count}
              <br />
              <span className="text-sage-600">{cats.length} {o.categories}</span>
            </span>
          </div>
        </div>

        {/* ── Cards: carousel on phones / tablets, 2 × 2 (wide cards) on desktop ── */}
        <div
          ref={track}
          onScroll={onScroll}
          className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] min-[360px]:-mx-5 min-[360px]:px-5 sm:-mx-8 sm:mt-12 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-2 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0"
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
        "ov-reveal group/card relative flex w-[84vw] max-w-[400px] shrink-0 snap-center flex-col overflow-hidden rounded-[30px] bg-white p-2.5 shadow-soft ring-1 ring-brand-500/10 transition-[transform,box-shadow] duration-500 sm:w-[46vw] lg:w-auto lg:max-w-none lg:flex-row lg:hover:-translate-y-1.5 lg:hover:shadow-[0_30px_70px_-30px_rgb(23_61_50/0.45)]",
        c.wide && "lg:col-span-2"
      )}
    >
      {/* cursor light */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-500 group-hover/card:opacity-100"
        style={{ background: "radial-gradient(420px circle at var(--mx, 50%) var(--my, 0%), rgb(141 191 159 / 0.14), transparent 60%)" }}
      />

      {/* stage */}
      <Link href={c.href} aria-label={c.cta} className={cn("relative block aspect-[4/3] shrink-0 overflow-hidden rounded-[22px] bg-brand-900 lg:aspect-auto lg:min-h-[330px]", c.wide ? "lg:w-[60%]" : "lg:w-[47%]")}>
        <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover/card:scale-[1.04]">{c.stage}</div>
        <span className="absolute left-3 top-3 z-[1] flex items-center gap-1.5 rounded-full bg-brand-900/70 px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-cream-100 ring-1 ring-cream-100/15 backdrop-blur-md ta:text-[10.5px] ta:tracking-normal">
          <Sparkles className="size-3.5 text-cream-300" />
          {c.tag}
        </span>
      </Link>

      {/* body */}
      <div className="relative flex min-w-0 flex-1 flex-col px-3 pb-3 pt-5 sm:px-4 lg:pb-2 lg:pl-5 lg:pr-3 lg:pt-4">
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
