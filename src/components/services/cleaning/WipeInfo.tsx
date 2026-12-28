"use client";

import type { ComponentType, RefObject } from "react";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { SERVICE_IDS, cleaningPath, serviceAnchor, whatsappLink } from "@/lib/site";
import type { CleaningId } from "./scenes";

type Props = {
  id: CleaningId;
  index: number;
  Icon: ComponentType<{ className?: string }>;
  percentRef: RefObject<HTMLSpanElement | null>;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Service name, tagline, live cleanliness meter, what's included and the WhatsApp booking button */
export default function WipeInfo({ id, index, Icon, percentRef }: Props) {
  const { t } = useLanguage();
  const s = t.services;
  const item = s.items[id];
  const number = pad(index + 1);

  return (
    <div className="relative flex shrink-0 flex-col px-1.5 pb-1.5 lg:justify-center lg:px-1 lg:py-4 lg:pr-5 short:justify-center short:overflow-y-auto short:py-1">
      {/* big outline number (desktop) */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-2 right-0 hidden font-display text-[110px] font-extrabold leading-none text-transparent [-webkit-text-stroke:1.5px_rgb(62_122_92/0.22)] lg:block"
      >
        {number}
      </span>

      <div className="flex items-center gap-2.5">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-500 text-cream-100 shadow-glow lg:size-10">
          <Icon className="size-[18px] lg:size-5" />
        </span>
        <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-sage-600 ta:tracking-normal">
          {t.tour.cleaning} · {number} / {pad(SERVICE_IDS.length)}
        </span>
      </div>

      <h2 id={`${serviceAnchor(id)}-title`} className="mt-2.5 text-[22px] font-bold leading-tight text-ink sm:text-2xl lg:mt-4 lg:text-[2.1rem] lg:leading-[1.08] ta:text-[19px] ta:leading-snug ta:sm:text-[22px] lg:ta:text-[1.6rem] short:mt-1.5 short:text-lg">
        {/* the title opens the service's own page (more detail, FAQ) */}
        <Link
          href={cleaningPath(id)}
          className="group/t inline rounded-md outline-none hover:text-brand-500 focus-visible:ring-2 focus-visible:ring-sage-600/50"
        >
          {t.serviceNames[id]}
          <ArrowUpRight
            aria-hidden
            className="ml-1 inline size-[0.7em] -translate-y-[0.08em] text-sage-600 transition-transform group-hover/t:-translate-y-[0.2em] group-hover/t:translate-x-[0.1em] motion-reduce:transition-none"
          />
        </Link>
      </h2>
      <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-snug text-ink-soft sm:text-[15px] lg:mt-3 lg:line-clamp-none lg:max-w-md lg:text-[15.5px] lg:leading-relaxed ta:text-[12.5px] ta:sm:text-[14px] lg:ta:text-[14px] short:line-clamp-2 short:text-[12.5px]">
        {item.tagline}
      </p>

      {/* cleanliness meter — width and % follow --wipe (updated without React renders) */}
      <div className="mt-3 flex items-center gap-3 lg:mt-5">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft ta:tracking-normal">{s.cleanliness}</span>
        <span aria-hidden className="relative h-2 flex-1 overflow-hidden rounded-full bg-cream-200 lg:max-w-60">
          <span className="svc-meter absolute inset-0 rounded-full bg-linear-to-r from-sage-600 to-cream-300" />
        </span>
        <span ref={percentRef} aria-hidden className="w-10 text-right font-display text-sm font-bold tabular-nums text-brand-500">
          0%
        </span>
      </div>

      <ul className="mt-3 grid gap-1.5 lg:mt-5 lg:gap-2 short:hidden">
        {item.points.map((p) => (
          <li key={p} className="flex items-start gap-2 text-[13px] font-medium leading-snug text-ink sm:text-sm lg:text-[15px] ta:text-[12.5px] ta:sm:text-[13.5px] lg:ta:text-[14px]">
            <span aria-hidden className="mt-px grid size-[18px] shrink-0 place-items-center rounded-full bg-cream-200 text-brand-500 lg:size-5">
              <Check className="size-3" />
            </span>
            {p}
          </li>
        ))}
      </ul>

      <ul className="mt-4 hidden flex-wrap gap-2 lg:flex">
        {item.chips.map((c) => (
          <li key={c} className="rounded-full bg-cream-200/70 px-3 py-1.5 text-[13px] font-semibold text-brand-500 ring-1 ring-brand-500/10">
            {c}
          </li>
        ))}
      </ul>

      <a
        href={whatsappLink(item.message)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3.5 flex h-11 items-center justify-center gap-2 rounded-2xl bg-brand-500 px-5 text-center text-[14px] font-bold leading-tight text-cream-100 shadow-glow outline-none transition-all hover:-translate-y-0.5 hover:bg-brand-600 focus-visible:ring-2 focus-visible:ring-sage-600/50 focus-visible:ring-offset-2 active:scale-[0.98] sm:h-12 lg:mt-6 lg:w-max lg:px-6 lg:text-[15px] ta:text-[13px] short:mt-2 short:h-10"
      >
        <FaWhatsapp aria-hidden className="size-[18px] shrink-0 text-whatsapp" />
        {item.cta}
      </a>
    </div>
  );
}
