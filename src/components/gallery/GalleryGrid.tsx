"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import type { GalleryItem } from "@/lib/gallery";
import { cn } from "@/lib/utils";
import GalleryCard, { GalleryCardSkeleton } from "./GalleryCard";

type Props = {
  status: "loading" | "ready" | "error";
  items: GalleryItem[];
  /** true when the API returned no photos at all (shows the "coming soon" note) */
  empty: boolean;
  skeletons: number;
  onOpen: (index: number) => void;
  className?: string;
};

/** Cards (or loading placeholders) plus the error / empty note — shared by the home section and /gallery */
export default function GalleryGrid({ status, items, empty, skeletons, onOpen, className }: Props) {
  const { t } = useLanguage();
  const g = t.gallery;
  const note = status === "error" ? g.error : status === "ready" && empty ? g.empty : null;

  return (
    <>
      <div aria-busy={status === "loading"} className={cn("grid gap-5 md:grid-cols-2 md:gap-6 lg:gap-8", className)}>
        {status === "loading" && (
          <>
            <span className="sr-only">{g.loading}</span>
            {Array.from({ length: skeletons }, (_, i) => (
              <GalleryCardSkeleton key={i} />
            ))}
          </>
        )}
        {status === "ready" && items.map((item, i) => <GalleryCard key={item.id} item={item} index={i} onOpen={onOpen} />)}
      </div>
      {note && (
        <p role="status" className="mt-8 rounded-2xl bg-white p-6 text-center text-ink-soft ring-1 ring-brand-500/10">
          {note}
        </p>
      )}
    </>
  );
}
