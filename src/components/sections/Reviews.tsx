"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, Quote, X } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { gsap, useGSAP } from "@/lib/gsap";
import { GOOGLE_RATING, GOOGLE_REVIEWS_URL, REVIEWS, type Review } from "@/lib/reviews";
import { cn } from "@/lib/utils";

const LONG = 230; // characters — longer reviews get "Read more" (opens the full review)

/** avatar tints, picked from the reviewer's name so each person keeps their colour */
const TINTS = ["bg-brand-500 text-cream-100", "bg-sage-600 text-white", "bg-brand-300 text-brand-500", "bg-[#2f9466] text-white", "bg-[#0e6b4c] text-cream-100"];
const tintOf = (name: string) => TINTS[[...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % TINTS.length];

function GoogleG({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={className}>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${value} / 5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 12 12" aria-hidden className="size-full">
          <path
            d="M6 .6 2.6 11.1l8.8-6.4H.6l8.8 6.4Z"
            strokeLinejoin="round"
            strokeWidth="1"
            fill={i < Math.round(value) ? "#FBBC05" : "#d9dcd5"}
            stroke={i < Math.round(value) ? "#FBBC05" : "#d9dcd5"}
          />
        </svg>
      ))}
    </span>
  );
}

function Card({ r, onOpen }: { r: Review; onOpen: (r: Review) => void }) {
  const { t } = useLanguage();
  const c = t.reviews;
  const long = r.text.length > LONG;

  return (
    <article className="group relative flex h-[300px] w-[290px] shrink-0 flex-col rounded-3xl bg-white/90 p-5 shadow-[0_18px_40px_-28px_rgb(10_31_25/0.45)] ring-1 ring-brand-500/10 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_28px_50px_-26px_rgb(10_31_25/0.5)] sm:h-[310px] sm:w-[360px] sm:p-6">
      <Quote aria-hidden className="absolute right-5 top-5 size-8 text-brand-300 transition-colors group-hover:text-brand-400" />

      {/* reviewer */}
      <header className="flex items-center gap-3 pr-10">
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-full font-display text-lg font-bold uppercase", tintOf(r.name))}>
          {r.name.trim()[0]}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-bold text-ink">{r.name}</span>
          <span className="block truncate text-[12px] text-ink-soft">{r.meta}</span>
        </span>
      </header>

      {/* rating + what it was for */}
      <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <Stars value={r.stars} className="h-4 w-[88px]" />
        <span className="rounded-full bg-canvas px-2.5 py-1 text-[11px] font-bold text-sage-600 ring-1 ring-brand-500/10 ta:text-[10.5px]">
          {c.tags[r.tag]}
        </span>
      </div>

      {/* the review, exactly as written */}
      <p lang="en" className="mt-3 line-clamp-5 whitespace-pre-line text-[14px] leading-relaxed text-ink/85 sm:text-[14.5px]">
        {r.text}
      </p>

      <footer className="mt-auto flex items-center justify-between gap-3 border-t border-brand-500/10 pt-3">
        <span className="flex min-w-0 items-center gap-1.5 truncate text-[11.5px] font-semibold text-ink-soft ta:text-[10.5px]">
          <GoogleG className="size-4 shrink-0" />
          {c.onGoogle}
        </span>
        {long && (
          <button
            type="button"
            onClick={() => onOpen(r)}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[12.5px] font-bold text-sage-600 transition-colors hover:bg-canvas hover:text-brand-500 ta:text-[11.5px]"
          >
            {c.readMore}
            <ArrowUpRight className="size-3.5" />
          </button>
        )}
      </footer>
    </article>
  );
}

/** one endless row: the list twice, slid left (or right) by half its width */
function Row({ items, reverse, seconds, onOpen, className }: { items: Review[]; reverse?: boolean; seconds: number; onOpen: (r: Review) => void; className?: string }) {
  return (
    <div className={cn("rv-row -mx-4 overflow-hidden py-3 min-[360px]:-mx-5 sm:-mx-8", className)}>
      <div
        className="rv-track flex w-max gap-4 pr-4 sm:gap-5 sm:pr-5"
        style={{ "--rv-dur": `${seconds}s`, "--rv-dir": reverse ? "reverse" : "normal" } as CSSProperties}
      >
        {[...items, ...items].map((r, i) => (
          <div key={i} aria-hidden={i >= items.length || undefined} className="flex">
            <Card r={r} onOpen={onOpen} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** full review in a dialog */
function ReviewDialog({ r, onClose }: { r: Review | null; onClose: () => void }) {
  const { t } = useLanguage();
  useEffect(() => {
    if (!r) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [r, onClose]);
  if (!r) return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={r.name} className="fixed inset-0 z-[80] grid place-items-center bg-brand-900/55 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[85svh] w-full max-w-xl overflow-y-auto rounded-3xl bg-cream-50 p-6 shadow-2xl ring-1 ring-brand-500/10 sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.reviews.readLess}
          className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white text-ink ring-1 ring-brand-500/10 hover:bg-canvas"
        >
          <X className="size-5" />
        </button>
        <header className="flex items-center gap-3 pr-12">
          <span className={cn("grid size-12 shrink-0 place-items-center rounded-full font-display text-xl font-bold uppercase", tintOf(r.name))}>{r.name.trim()[0]}</span>
          <span className="min-w-0">
            <span className="block truncate text-base font-bold text-ink">{r.name}</span>
            <span className="block truncate text-[12.5px] text-ink-soft">{r.meta}</span>
          </span>
        </header>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Stars value={r.stars} className="h-[18px] w-[100px]" />
          <span className="rounded-full bg-canvas px-2.5 py-1 text-[11.5px] font-bold text-sage-600 ring-1 ring-brand-500/10">{t.reviews.tags[r.tag]}</span>
        </div>
        <p lang="en" className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-ink/90">{r.text}</p>
        <a
          href={GOOGLE_REVIEWS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 flex items-center gap-1.5 text-[13px] font-semibold text-sage-600 hover:text-brand-500"
        >
          <GoogleG className="size-4" />
          {t.reviews.onGoogle}
          <ArrowUpRight className="size-3.5" />
        </a>
      </div>
    </div>,
    document.body
  );
}

export default function Reviews() {
  const { t, lang } = useLanguage();
  const c = t.reviews;
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<Review | null>(null);
  const close = useCallback(() => setOpen(null), []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".rv-reveal", {
          y: 40,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          stagger: 0.1,
          scrollTrigger: { trigger: ref.current, start: "top 78%", once: true },
        });
        gsap.from(".rv-rows", {
          y: 50,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: { trigger: ".rv-rows", start: "top 85%", once: true },
        });
      });
    },
    { scope: ref }
  );

  return (
    <section ref={ref} id="reviews" aria-labelledby="reviews-title" className="relative isolate overflow-x-clip bg-canvas py-16 sm:py-24 lg:py-28">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-40 top-10 size-[420px] rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.35),transparent)] lg:size-[620px]" />
        <div className="absolute -left-48 bottom-0 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.7),transparent)] lg:size-[680px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 min-[360px]:px-5 sm:px-8">
        {/* ── Heading + Google rating ── */}
        <div key={lang} className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
          <div className="max-w-3xl">
            <span className="rv-reveal inline-flex items-center gap-2 rounded-full bg-cream-50 px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 ring-1 ring-brand-500/10 ta:tracking-normal">
              <GoogleG className="size-3.5" />
              {c.eyebrow}
            </span>
            <h2
              id="reviews-title"
              className="rv-reveal mt-4 text-[clamp(1.9rem,8.4vw,4rem)] font-bold leading-[1.04] text-ink lg:text-[3.4rem] ta:text-[clamp(1.5rem,6.4vw,3rem)] ta:leading-[1.3] ta:lg:text-[2.6rem]"
            >
              {c.title[0]} <span className="text-sage-600">{c.title[1]}</span>
            </h2>
            <p className="rv-reveal mt-4 max-w-xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">
              {c.subtitle}
              {c.original && <span className="mt-1 block text-[12px] font-semibold text-sage-600 sm:text-[13px]">({c.original})</span>}
            </p>
          </div>

          <a
            href={GOOGLE_REVIEWS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rv-reveal group flex items-center gap-5 rounded-3xl bg-white/90 p-5 shadow-[0_24px_50px_-30px_rgb(10_31_25/0.5)] ring-1 ring-brand-500/10 transition-transform hover:-translate-y-1 sm:p-6"
          >
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-canvas ring-1 ring-brand-500/10">
              <GoogleG className="size-8" />
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-3">
                <span className="font-display text-[2.6rem] font-extrabold leading-none text-brand-500">{GOOGLE_RATING.score}</span>
                <span>
                  <Stars value={GOOGLE_RATING.score} className="h-[18px] w-[100px]" />
                  <span className="mt-1 block text-[13px] font-semibold text-ink-soft ta:text-[12px]">
                    {GOOGLE_RATING.count} {c.basedOn}
                  </span>
                </span>
              </span>
              <span className="mt-2.5 flex items-center gap-1 text-[13px] font-bold text-sage-600 group-hover:text-brand-500 ta:text-[12px]">
                {c.readAll}
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            </span>
          </a>
        </div>

        {/* ── Reviews: one row, moving left on its own. Hover or open a review to pause ── */}
        <div className={cn("rv-rows mt-10 sm:mt-14", open && "rv-paused")}>
          <Row items={REVIEWS} seconds={REVIEWS.length * 8} onOpen={setOpen} />
        </div>

        <div className="mt-8 flex justify-center sm:mt-10">
          <a
            href={GOOGLE_REVIEWS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center gap-2 rounded-2xl bg-brand-500 px-6 text-sm font-bold text-cream-100 shadow-glow transition-colors hover:bg-brand-600"
          >
            <GoogleG className="size-4 rounded-full bg-white p-[1px]" />
            {c.readAll}
            <ArrowUpRight className="size-4" />
          </a>
        </div>
      </div>

      <ReviewDialog r={open} onClose={close} />
    </section>
  );
}
