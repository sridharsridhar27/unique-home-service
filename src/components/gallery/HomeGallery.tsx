"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Images } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { useInView } from "@/hooks/useInView";
import { useGallery } from "@/lib/gallery";
import { cn } from "@/lib/utils";
import GalleryGrid from "./GalleryGrid";
import Lightbox from "./Lightbox";

const HOME_COUNT = 4;
const HOME_LIMIT = 48;

function ViewAll({ className }: { className?: string }) {
  const { t } = useLanguage();
  return (
    <Link
      href="/gallery"
      className={cn(
        "group h-12 items-center gap-2 rounded-2xl bg-brand-500 px-6 text-sm font-bold text-cream-100 shadow-glow outline-none transition-colors hover:bg-brand-600 focus-visible:ring-2 focus-visible:ring-sage-600 focus-visible:ring-offset-2",
        className
      )}
    >
      {t.gallery.viewAll}
      <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
    </Link>
  );
}

/** Home page "Our work" section: up to 4 before/after jobs + a link to /gallery */
export default function HomeGallery() {
  const { t, lang } = useLanguage();
  const g = t.gallery;
  const section = useRef<HTMLElement>(null);
  // don't call the API until the visitor scrolls within ~one screen of the section (it stays loaded after)
  const [wanted, setWanted] = useState(false);
  const near = useInView(section, "800px 0px", false);
  if (near && !wanted) setWanted(true);
  const { status, items } = useGallery(HOME_LIMIT, { enabled: wanted });
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);

  // the "Show on home page" picks first; if none are picked yet, the latest jobs
  const shown = useMemo(() => {
    const featured = items.filter((i) => i.featured);
    return (featured.length ? featured : items).slice(0, HOME_COUNT);
  }, [items]);

  return (
    <section ref={section} id="gallery" aria-labelledby="gallery-title" className="relative overflow-x-clip bg-cream-50 py-16 sm:py-24 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 min-[360px]:px-5 sm:px-8">
        <div key={lang} className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-sage-600 ring-1 ring-brand-500/10 ta:tracking-normal">
              <Images aria-hidden className="size-3.5" />
              {g.eyebrow}
            </span>
            <h2
              id="gallery-title"
              className="mt-4 text-[clamp(1.9rem,8.4vw,4rem)] font-bold leading-[1.04] text-ink lg:text-[3.4rem] ta:text-[clamp(1.5rem,6.4vw,3rem)] ta:leading-[1.3] ta:lg:text-[2.6rem]"
            >
              {g.title[0]} <span className="text-sage-600">{g.title[1]}</span>
            </h2>
            <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">{g.subtitle}</p>
          </div>
          {items.length > 0 && <ViewAll className="hidden sm:flex" />}
        </div>

        <GalleryGrid status={status} items={shown} empty={items.length === 0} skeletons={2} onOpen={setOpen} className="mt-10 sm:mt-14" />

        {items.length > 0 && (
          <div className="mt-8 flex justify-center sm:hidden">
            <ViewAll className="flex" />
          </div>
        )}
      </div>

      <Lightbox items={shown} index={open} onClose={close} onIndex={setOpen} />
    </section>
  );
}
