"use client";

import Image from "next/image";
import Link from "next/link";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { cn } from "@/lib/utils";
import { FOCUS } from "./config";
import Ratings from "./Ratings";

/** Logo + name + tagline, the one-line about, and the rating pills */
export default function FooterBrand() {
  const { t } = useLanguage();
  const f = t.footer;
  return (
    <div className="min-w-0">
      <Link href="/" className={cn("inline-flex max-w-full items-center gap-3 rounded-2xl", FOCUS)}>
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-cream-50 p-1.5 shadow-[0_12px_28px_-14px_rgb(0_0_0/0.6)] ring-4 ring-white/10">
          <Image src="/logo-mark.svg" alt="" width={504} height={532} unoptimized className="h-11 w-auto" />
        </span>
        <span className="min-w-0">
          <span className="block font-brand text-[20px] font-extrabold leading-tight tracking-tight max-[359px]:text-[18px]">
            Unique <span className="text-cream-300">Home</span> Service
          </span>
          <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-cream-300/90 ta:text-[11px] ta:normal-case ta:tracking-normal">
            {t.brand.tagline.join(" ")}
          </span>
        </span>
      </Link>
      <p className="mt-5 text-[14px] leading-relaxed text-cream-100/70 ta:text-[13px]">{f.about}</p>
      <Ratings googleLabel={f.reviewsOnGoogle} justdialLabel={f.ratingsOnJustdial} />
    </div>
  );
}
