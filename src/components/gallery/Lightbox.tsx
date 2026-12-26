"use client";

import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, MapPin, X } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { useScrollLock } from "@/hooks/useScrollLock";
import { categoryLabel, serviceName, titleOf, type GalleryItem } from "@/lib/gallery";
import BeforeAfter from "./BeforeAfter";

type Props = {
  items: GalleryItem[];
  index: number | null;
  onClose: () => void;
  onIndex: (i: number) => void;
};

const FOCUSABLE = 'button, [href], [tabindex]:not([tabindex="-1"])';

/** Warm the browser cache for the photos either side, so ← → feels instant */
function preload(item: GalleryItem | undefined) {
  if (!item) return;
  for (const src of [item.beforeUrl, item.afterUrl]) {
    const img = new window.Image();
    img.decoding = "async";
    img.src = src;
  }
}

/**
 * Full-screen before/after viewer.
 * Locks page scroll, moves focus inside (and back to the card's button on close),
 * keeps Tab inside the dialog, and flips photos with ← → (unless the slider has focus).
 */
export default function Lightbox({ items, index, onClose, onIndex }: Props) {
  const { t, lang } = useLanguage();
  const g = t.gallery;
  const count = items.length;
  const open = index !== null && index < count;
  const panel = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useScrollLock(open, onClose);

  // focus in on open, back to whatever opened it on close
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus({ preventScroll: true });
    return () => opener?.focus({ preventScroll: true });
  }, [open]);

  // ← → between photos
  useEffect(() => {
    if (!open || count < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.getAttribute("role") === "slider") return;
      if (e.key === "ArrowRight") onIndex((index + 1) % count);
      else if (e.key === "ArrowLeft") onIndex((index - 1 + count) % count);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, index, count, onIndex]);

  useEffect(() => {
    if (!open || count < 2) return;
    preload(items[(index + 1) % count]);
    preload(items[(index - 1 + count) % count]);
  }, [open, index, count, items]);

  if (!open) return null;
  const item = items[index];
  const title = titleOf(item, lang);
  const service = serviceName(t, item.serviceId);

  const trapTab = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !panel.current) return;
    const nodes = panel.current.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const navBtn =
    "absolute top-[37%] grid size-11 place-items-center rounded-full bg-white/90 text-brand-500 shadow-lg outline-none transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-cream-100 sm:bg-white/10 sm:text-white sm:ring-1 sm:ring-white/20 sm:hover:bg-white/20";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
      onKeyDown={trapTab}
      onClick={onClose}
      className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-brand-900/85 p-3 pt-16 backdrop-blur-sm sm:p-6 sm:pt-20 short:pt-14! short:pb-3!"
    >
      <div
        ref={panel}
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
        // phones: arrows sit on the photo; sm+: they sit beside it, so leave 4rem each side for them
        className="relative mx-auto my-auto w-[min(100%,calc(74svh*4/3))] sm:w-[min(calc(100%-9rem),calc(74svh*4/3))] short:w-[min(calc(100%-9rem),calc(52svh*4/3))]!"
      >
        <BeforeAfter
          key={item.id}
          before={item.beforeUrl}
          after={item.afterUrl}
          alt={title}
          beforeLabel={g.before}
          afterLabel={g.after}
          compareLabel={g.compare}
          className="aspect-[4/3] w-full rounded-[22px] shadow-2xl"
        />

        <div className="mt-4 flex items-start justify-between gap-4 text-cream-100 short:mt-2">
          <div className="min-w-0">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-cream-300 ta:normal-case ta:tracking-normal">
              {categoryLabel(t, item.category)}
              {service && <span className="normal-case tracking-normal text-cream-100/70"> · {service}</span>}
            </p>
            <h3 id="lightbox-title" className="mt-1 text-lg font-bold [overflow-wrap:anywhere] sm:text-xl ta:text-base short:line-clamp-2 short:text-base short:ta:text-sm">
              {title}
            </h3>
            {item.location && (
              <p className="mt-1 flex items-center gap-1 text-[13px] text-cream-100/70 short:hidden">
                <MapPin aria-hidden className="size-3.5" />
                {item.location}
              </p>
            )}
          </div>
          <span aria-live="polite" className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-[12.5px] font-semibold tabular-nums">
            {index + 1} / {count}
          </span>
        </div>

        <button
          ref={closeBtn}
          type="button"
          onClick={onClose}
          aria-label={g.close}
          className="absolute -top-3 right-0 grid size-11 -translate-y-full place-items-center rounded-full bg-white/10 text-white outline-none ring-1 ring-white/20 transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-cream-100"
        >
          <X aria-hidden className="size-5" />
        </button>
        {count > 1 && (
          <>
            <button type="button" onClick={() => onIndex((index - 1 + count) % count)} aria-label={g.previous} className={`${navBtn} left-2 sm:-left-16`}>
              <ChevronLeft aria-hidden className="size-5" />
            </button>
            <button type="button" onClick={() => onIndex((index + 1) % count)} aria-label={g.next} className={`${navBtn} right-2 sm:-right-16`}>
              <ChevronRight aria-hidden className="size-5" />
            </button>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
