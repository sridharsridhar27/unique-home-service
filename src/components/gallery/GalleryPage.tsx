"use client";

import { useCallback, useMemo, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import ContactDock from "@/components/layout/ContactDock";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { useGallery, type GalleryCategory } from "@/lib/gallery";
import FilterChips, { type GalleryFilter } from "./FilterChips";
import GalleryGrid from "./GalleryGrid";
import Lightbox from "./Lightbox";

const PAGE_LIMIT = 100;

/** /gallery — every published job, filterable by category */
export default function GalleryPage() {
  const { t, lang } = useLanguage();
  const g = t.gallery;
  const { status, items } = useGallery(PAGE_LIMIT);
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const choose = useCallback((f: GalleryFilter) => {
    setFilter(f);
    setOpen(null);
  }, []);

  const counts = useMemo(() => {
    const c = new Map<GalleryCategory, number>();
    for (const i of items) c.set(i.category, (c.get(i.category) ?? 0) + 1);
    return c;
  }, [items]);
  const shown = useMemo(() => (filter === "all" ? items : items.filter((i) => i.category === filter)), [items, filter]);

  return (
    <>
      <Navbar />
      <main className="pb-24 pt-28 sm:pt-32 md:pb-16">
        <div className="mx-auto max-w-7xl px-4 min-[360px]:px-5 sm:px-8">
          <Breadcrumb current={t.nav.gallery} section={false} />

          <h1
            key={lang}
            className="mt-4 text-[clamp(2rem,8vw,4rem)] font-bold leading-[1.04] text-ink ta:text-[clamp(1.6rem,6.4vw,3rem)] ta:leading-[1.3]"
          >
            {g.pageTitle[0]} <span className="text-sage-600">{g.pageTitle[1]}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">{g.pageSubtitle}</p>

          {items.length > 0 && <FilterChips value={filter} onChange={choose} total={items.length} counts={counts} className="mt-8" />}

          <GalleryGrid status={status} items={shown} empty={items.length === 0} skeletons={6} onOpen={setOpen} className="mt-8" />
        </div>
        <Lightbox items={shown} index={open} onClose={close} onIndex={setOpen} />
      </main>
      <Footer />
      <ContactDock />
    </>
  );
}
