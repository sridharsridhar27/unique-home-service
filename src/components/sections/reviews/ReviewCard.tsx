"use client";

import { memo } from "react";
import { ArrowUpRight, Quote } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { Review } from "@/lib/reviews";
import { cn } from "@/lib/utils";
import GoogleG from "./GoogleG";
import Stars from "./Stars";
import { LONG_REVIEW, initialOf, tintOf } from "./utils";

/** One Google review, shown exactly as written. Long ones get "Read more". */
function ReviewCard({ review: r, onOpen }: { review: Review; onOpen: (r: Review) => void }) {
  const { t } = useLanguage();
  const c = t.reviews;
  const long = r.text.length > LONG_REVIEW;

  return (
    <article className="group relative flex h-[300px] w-[290px] shrink-0 flex-col rounded-3xl bg-white/90 p-5 shadow-[0_18px_40px_-28px_rgb(10_31_25/0.45)] ring-1 ring-brand-500/10 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_28px_50px_-26px_rgb(10_31_25/0.5)] max-[359px]:w-[260px] sm:h-[310px] sm:w-[360px] sm:p-6">
      <Quote aria-hidden className="absolute right-5 top-5 size-8 text-brand-300 transition-colors group-hover:text-brand-400" />

      {/* reviewer */}
      <header className="flex items-center gap-3 pr-10">
        <span aria-hidden className={cn("grid size-11 shrink-0 place-items-center rounded-full font-display text-lg font-bold uppercase", tintOf(r.name))}>
          {initialOf(r.name)}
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
            aria-haspopup="dialog"
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[12.5px] font-bold text-sage-600 outline-none transition-colors hover:bg-canvas hover:text-brand-500 focus-visible:ring-2 focus-visible:ring-sage-600/50 ta:text-[11.5px]"
          >
            {c.readMore}
            <ArrowUpRight aria-hidden className="size-3.5" />
          </button>
        )}
      </footer>
    </article>
  );
}

export default memo(ReviewCard);
