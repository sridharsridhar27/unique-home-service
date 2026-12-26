"use client";

import { memo } from "react";
import { MapPin, Maximize2 } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { categoryLabel, serviceName, titleOf, type GalleryItem } from "@/lib/gallery";
import BeforeAfter from "./BeforeAfter";

type Props = {
  item: GalleryItem;
  /** position in the list, handed back to onOpen so the parent can pass one stable callback */
  index: number;
  onOpen: (index: number) => void;
};

/** One job: before/after slider, an enlarge button, and the service + place underneath */
function GalleryCard({ item, index, onOpen }: Props) {
  const { t, lang } = useLanguage();
  const g = t.gallery;
  const title = titleOf(item, lang);
  const service = serviceName(t, item.serviceId);

  return (
    <article className="group overflow-hidden rounded-[26px] bg-white/90 shadow-[0_22px_50px_-32px_rgb(10_31_25/0.55)] ring-1 ring-brand-500/10 transition-[transform,box-shadow] duration-300 [contain:layout_paint] hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgb(10_31_25/0.6)] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative">
        <BeforeAfter
          before={item.beforeUrl}
          after={item.afterUrl}
          alt={title}
          beforeLabel={g.before}
          afterLabel={g.after}
          compareLabel={g.compare}
          className="aspect-[4/3]"
        />
        <button
          type="button"
          onClick={() => onOpen(index)}
          onPointerDown={(e) => e.stopPropagation()}
          aria-label={`${g.enlarge}: ${title}`}
          aria-haspopup="dialog"
          className="absolute bottom-3 right-3 grid size-10 place-items-center rounded-full bg-white/90 text-brand-500 shadow-md outline-none backdrop-blur transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-sage-600"
        >
          <Maximize2 aria-hidden className="size-4" />
        </button>
      </div>

      <div className="flex items-start justify-between gap-3 p-4 min-[360px]:p-5 sm:p-6">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] font-bold uppercase tracking-[0.12em] text-sage-600 ta:normal-case ta:tracking-normal">
            {categoryLabel(t, item.category)}
            {service && (
              <>
                <span aria-hidden className="text-ink/25">
                  ·
                </span>
                <span className="normal-case tracking-normal">{service}</span>
              </>
            )}
          </p>
          <h3 className="mt-1.5 text-[17px] font-bold leading-snug text-ink [overflow-wrap:anywhere] sm:text-[19px] ta:text-[15.5px] ta:sm:text-[17px]">{title}</h3>
        </div>
        {item.location && (
          <span className="flex max-w-[45%] shrink-0 items-center gap-1 rounded-full bg-canvas px-2.5 py-1 text-[11.5px] font-semibold text-ink-soft ring-1 ring-brand-500/10">
            <MapPin aria-hidden className="size-3 shrink-0" />
            <span className="truncate">{item.location}</span>
          </span>
        )}
      </div>
    </article>
  );
}

export default memo(GalleryCard);

export function GalleryCardSkeleton() {
  return (
    <div aria-hidden className="overflow-hidden rounded-[26px] bg-white/70 ring-1 ring-brand-500/10">
      <div className="aspect-[4/3] animate-pulse bg-ink/[0.06] motion-reduce:animate-none" />
      <div className="space-y-2 p-5">
        <div className="h-3 w-24 animate-pulse rounded bg-ink/10 motion-reduce:animate-none" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-ink/10 motion-reduce:animate-none" />
      </div>
    </div>
  );
}
