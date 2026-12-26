"use client";

import { memo, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import ServiceMarquee from "./ServiceMarquee";
import type { Category } from "./useCategories";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * One category: dark live-preview stage, title + description, a scrolling strip of its
 * services and one clear button. Phones: a carousel slide. Laptops: image beside text.
 */
function CategoryCard({ category: c, index, countLabel }: { category: Category; index: number; countLabel: string }) {
  const cardRef = useRef<HTMLElement>(null);
  const rect = useRef<DOMRect | null>(null);

  // soft light that follows the mouse (desktop). The card is measured once per hover, not per move.
  const onEnter = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") rect.current = cardRef.current?.getBoundingClientRect() ?? null;
  };
  const onMove = (e: React.PointerEvent) => {
    const el = cardRef.current;
    const r = rect.current;
    if (!el || !r || e.pointerType !== "mouse") return;
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <article
      ref={cardRef}
      onPointerEnter={onEnter}
      onPointerMove={onMove}
      aria-labelledby={`cat-${c.key}`}
      className={cn(
        "ov-reveal group/card relative flex w-[84vw] max-w-[400px] shrink-0 snap-center flex-col overflow-hidden rounded-[30px] bg-white p-2.5 shadow-soft ring-1 ring-brand-500/10 transition-[transform,box-shadow] duration-500 sm:w-[46vw] lg:w-auto lg:max-w-none lg:flex-row lg:hover:-translate-y-1.5 lg:hover:shadow-[0_30px_70px_-30px_rgb(23_61_50/0.45)] xl:flex-col",
        c.wide && "lg:col-span-2 xl:col-span-3 xl:flex-row",
      )}
    >
      {/* cursor light */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-500 group-hover/card:opacity-100"
        style={{ background: "radial-gradient(420px circle at var(--mx, 50%) var(--my, 0%), rgb(141 191 159 / 0.14), transparent 60%)" }}
      />

      {/* stage */}
      <Link
        href={c.href}
        aria-label={c.cta}
        tabIndex={-1} // the title and button already link here; skip the duplicate for keyboard users
        className={cn(
          "relative block aspect-[4/3] shrink-0 overflow-hidden rounded-[22px] bg-brand-900 lg:aspect-auto lg:min-h-[330px] lg:w-[47%] xl:aspect-[4/3] xl:min-h-0 xl:w-auto",
          c.wide && "lg:w-[58%] xl:aspect-auto xl:min-h-[340px] xl:w-[62%]",
        )}
      >
        <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover/card:scale-[1.04] motion-reduce:transition-none">
          {c.stage}
        </div>
        <span className="absolute left-3 top-3 z-[1] flex items-center gap-1.5 rounded-full bg-brand-900/70 px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-cream-100 ring-1 ring-cream-100/15 backdrop-blur-md ta:text-[10.5px] ta:tracking-normal">
          <Sparkles aria-hidden className="size-3.5 text-cream-300" />
          {c.tag}
        </span>
      </Link>

      {/* body */}
      <div
        className={cn(
          "relative flex min-w-0 flex-1 flex-col px-3 pb-3 pt-5 sm:px-4 lg:pb-2 lg:pl-5 lg:pr-3 lg:pt-4 xl:px-4 xl:pb-3 xl:pt-5",
          c.wide && "xl:pb-2 xl:pl-6 xl:pr-4 xl:pt-5",
        )}
      >
        {/* big outlined number — hidden on laptops, where the text column beside the preview is narrow */}
        <span aria-hidden className="pointer-events-none absolute right-4 top-3 font-display lg:max-xl:hidden text-[52px] sm:text-[64px] font-extrabold leading-none text-transparent [-webkit-text-stroke:1.25px_rgb(23_61_50/0.12)]">
          {pad(index + 1)}
        </span>
        <span className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-sage-600 ta:tracking-normal">
          {pad(c.links.length)} {countLabel}
        </span>
        <h3 id={`cat-${c.key}`} className="mt-1 pr-[4.5rem] text-[24px] font-bold hyphens-auto max-[359px]:text-[21px] sm:pr-[5.25rem] lg:max-xl:pr-0 leading-tight text-ink sm:text-[26px] ta:text-[19px] ta:leading-snug ta:sm:text-[21px]">
          <Link href={c.href} className="rounded-md outline-none hover:text-brand-600 focus-visible:ring-2 focus-visible:ring-sage-600/50">
            {c.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-[14px] leading-snug text-ink-soft ta:text-[12.5px] ta:leading-relaxed">{c.desc}</p>

        <ServiceMarquee links={c.links} />

        <div className="min-h-4 flex-1" />
        <Link
          href={c.href}
          className="group/cta flex items-center justify-between gap-3 rounded-2xl bg-brand-500 py-2 pl-5 pr-2 text-[14px] font-bold text-cream-100 shadow-glow outline-none transition-colors hover:bg-brand-600 focus-visible:ring-2 focus-visible:ring-sage-600/50 focus-visible:ring-offset-2 ta:text-[13px]"
        >
          <span className="min-w-0 py-1 leading-tight">{c.cta}</span>
          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-cream-100 text-brand-500 transition-transform duration-300 group-hover/cta:rotate-45">
            <ArrowUpRight className="size-4" />
          </span>
        </Link>
      </div>
    </article>
  );
}

export default memo(CategoryCard);
