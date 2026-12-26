"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, X } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { useScrollLock } from "@/hooks/useScrollLock";
import { GOOGLE_REVIEWS_URL, type Review } from "@/lib/reviews";
import { cn } from "@/lib/utils";
import GoogleG from "./GoogleG";
import Stars from "./Stars";
import { initialOf, tintOf } from "./utils";

/**
 * The full review in a modal dialog.
 * Locks page scroll, closes on Escape / backdrop click, keeps Tab inside the dialog
 * and returns focus to the "Read more" button that opened it.
 */
export default function ReviewDialog({ review: r, onClose }: { review: Review | null; onClose: () => void }) {
  const { t } = useLanguage();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = r !== null;

  useScrollLock(open, onClose);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });

    // keep keyboard focus inside the dialog
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !panelRef.current) return;
      const items = panelRef.current.querySelectorAll<HTMLElement>("a[href], button");
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus({ preventScroll: true });
    };
  }, [open]);

  if (!r) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] grid place-items-center bg-brand-900/55 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-dialog-name"
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[85svh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-3xl bg-cream-50 p-6 shadow-2xl ring-1 ring-brand-500/10 sm:p-8"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={t.reviews.readLess}
          className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white text-ink outline-none ring-1 ring-brand-500/10 hover:bg-canvas focus-visible:ring-2 focus-visible:ring-sage-600/50"
        >
          <X aria-hidden className="size-5" />
        </button>

        <header className="flex items-center gap-3 pr-12">
          <span aria-hidden className={cn("grid size-12 shrink-0 place-items-center rounded-full font-display text-xl font-bold uppercase", tintOf(r.name))}>
            {initialOf(r.name)}
          </span>
          <span className="min-w-0">
            <span id="review-dialog-name" className="block truncate text-base font-bold text-ink">
              {r.name}
            </span>
            <span className="block truncate text-[12.5px] text-ink-soft">{r.meta}</span>
          </span>
        </header>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Stars value={r.stars} className="h-[18px] w-[100px]" />
          <span className="rounded-full bg-canvas px-2.5 py-1 text-[11.5px] font-bold text-sage-600 ring-1 ring-brand-500/10">{t.reviews.tags[r.tag]}</span>
        </div>

        <p lang="en" className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-ink/90">
          {r.text}
        </p>

        <a
          href={GOOGLE_REVIEWS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-1.5 rounded-md text-[13px] font-semibold text-sage-600 outline-none hover:text-brand-500 focus-visible:ring-2 focus-visible:ring-sage-600/50"
        >
          <GoogleG className="size-4" />
          {t.reviews.onGoogle}
          <ArrowUpRight aria-hidden className="size-3.5" />
        </a>
      </div>
    </div>,
    document.body,
  );
}
