"use client";

import { useCallback, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { usePauseOffscreen } from "@/hooks/usePauseOffscreen";
import { gsap, useGSAP } from "@/lib/gsap";
import { GOOGLE_RATING, GOOGLE_REVIEWS_URL, REVIEWS, type Review } from "@/lib/reviews";
import GoogleG from "./GoogleG";
import ReviewDialog from "./ReviewDialog";
import ReviewMarquee from "./ReviewMarquee";
import Stars from "./Stars";

/** Real Google reviews: heading + overall rating, one endless moving row, link to all reviews */
export default function Reviews() {
  const { t, lang } = useLanguage();
  const c = t.reviews;
  const sectionRef = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<Review | null>(null);
  const close = useCallback(() => setOpen(null), []);

  usePauseOffscreen(sectionRef); // the moving row is a CSS loop: freeze it off-screen

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        const rise = { y: 40, opacity: 0, duration: 0.9, ease: "power3.out" };
        gsap.from(".rv-reveal", { ...rise, stagger: 0.1, scrollTrigger: { trigger: sectionRef.current, start: "top 78%", once: true } });
        gsap.from(".rv-rows", { ...rise, y: 50, scrollTrigger: { trigger: ".rv-rows", start: "top 85%", once: true } });
      });
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} id="reviews" aria-labelledby="reviews-title" className="relative isolate overflow-x-clip bg-canvas py-16 sm:py-24 lg:py-28">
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

          <RatingCard readAll={c.readAll} basedOn={c.basedOn} />
        </div>

        {/* ── One row, moving left on its own. Hover, focus or open a review to pause ── */}
        <div className="rv-rows mt-10 sm:mt-14">
          <ReviewMarquee reviews={REVIEWS} onOpen={setOpen} paused={open !== null} />
        </div>

        <div className="mt-8 flex justify-center sm:mt-10">
          <a
            href={GOOGLE_REVIEWS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center gap-2 rounded-2xl bg-brand-500 px-6 text-sm font-bold text-cream-100 shadow-glow outline-none transition-colors hover:bg-brand-600 focus-visible:ring-2 focus-visible:ring-sage-600/50 focus-visible:ring-offset-2"
          >
            <GoogleG className="size-4 rounded-full bg-white p-[1px]" />
            {c.readAll}
            <ArrowUpRight aria-hidden className="size-4" />
          </a>
        </div>
      </div>

      <ReviewDialog review={open} onClose={close} />
    </section>
  );
}

/** Overall Google rating → opens all reviews on Google */
function RatingCard({ readAll, basedOn }: { readAll: string; basedOn: string }) {
  return (
    <a
      href={GOOGLE_REVIEWS_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="rv-reveal group flex items-center gap-4 rounded-3xl bg-white/90 p-5 shadow-[0_24px_50px_-30px_rgb(10_31_25/0.5)] outline-none ring-1 ring-brand-500/10 transition-transform hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-sage-600/50 min-[360px]:gap-5 sm:p-6"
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
              {GOOGLE_RATING.count} {basedOn}
            </span>
          </span>
        </span>
        <span className="mt-2.5 flex items-center gap-1 text-[13px] font-bold text-sage-600 group-hover:text-brand-500 ta:text-[12px]">
          {readAll}
          <ArrowUpRight aria-hidden className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </span>
    </a>
  );
}
