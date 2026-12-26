"use client";

import { memo } from "react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { GALLERY_CATEGORIES, categoryLabel, type GalleryCategory } from "@/lib/gallery";
import { cn } from "@/lib/utils";

export type GalleryFilter = GalleryCategory | "all";

type Props = {
  value: GalleryFilter;
  onChange: (value: GalleryFilter) => void;
  total: number;
  counts: Map<GalleryCategory, number>;
  className?: string;
};

const chip = (active: boolean) =>
  cn(
    "flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-[13.5px] font-semibold outline-none ring-1 transition-colors focus-visible:ring-2 focus-visible:ring-sage-600 ta:text-[12.5px] max-[359px]:px-3.5 max-[359px]:text-[12.5px] max-[359px]:ta:text-[11.5px]",
    active ? "bg-brand-500 text-cream-100 ring-brand-500" : "bg-white text-ink ring-brand-500/10 hover:bg-cream-50"
  );

/** "All" + one chip per category that has photos, each with its count (a toggle group) */
function FilterChips({ value, onChange, total, counts, className }: Props) {
  const { t } = useLanguage();
  const g = t.gallery;
  const options: { id: GalleryFilter; label: string; n: number }[] = [
    { id: "all", label: g.all, n: total },
    ...GALLERY_CATEGORIES.filter((c) => counts.has(c)).map((c) => ({ id: c, label: categoryLabel(t, c), n: counts.get(c) ?? 0 })),
  ];

  return (
    <div role="group" aria-label={t.nav.gallery} className={cn("flex flex-wrap gap-2 min-[360px]:gap-2.5", className)}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className={chip(value === o.id)}>
          {o.label}
          <span className="text-[12px] tabular-nums opacity-70">{o.n}</span>
        </button>
      ))}
    </div>
  );
}

export default memo(FilterChips);
