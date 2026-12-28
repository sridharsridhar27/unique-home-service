"use client";

import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A service page's main heading for search ("Cleaning services in Tirupattur"), shown in the small badge style
 * above the big creative title. The count ("· 07") sits outside the <h1> so it isn't part of the heading text.
 */
export default function SeoHeading({ id, text, count, className }: { id: string; text: string; count?: number; className?: string }) {
  return (
    <div
      className={cn(
        "mt-6 inline-flex max-w-full items-center gap-2 rounded-full bg-canvas px-3.5 py-1.5 text-[12px] font-bold uppercase leading-snug tracking-[0.16em] text-sage-600 ring-1 ring-brand-500/10 max-[359px]:tracking-[0.1em] ta:normal-case ta:tracking-normal",
        className
      )}
    >
      <Sparkles aria-hidden className="size-3.5 shrink-0" />
      <div className="min-w-0">
        <h1 id={id} className="inline font-sans text-[length:inherit] font-bold tracking-[inherit]">
          {text}
        </h1>
        {count !== undefined && <span aria-hidden> · {String(count).padStart(2, "0")}</span>}
      </div>
    </div>
  );
}
