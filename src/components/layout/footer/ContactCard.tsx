"use client";

import { CalendarDays, Clock, MapPin, Phone } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { SITE, whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";
import { FOCUS } from "./config";
import OpenBadge from "./OpenBadge";

const action =
  "flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 text-[13px] max-[359px]:gap-1 max-[359px]:px-1.5 font-bold transition-transform hover:-translate-y-0.5 motion-reduce:hover:translate-y-0";

/** Office address, Call / WhatsApp, the phone number, and opening hours with a live open/closed pill */
export default function ContactCard({ open }: { open: boolean | null }) {
  const { t } = useLanguage();
  const f = t.footer;
  return (
    <div className="@container min-w-0 rounded-[26px] bg-white/[0.06] p-4 ring-1 ring-cream-300/15 backdrop-blur-sm min-[360px]:p-5 sm:p-6">
      <h2 className="inline-flex rounded-full bg-cream-300/15 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-cream-300 ta:text-[11px] ta:normal-case ta:tracking-normal">
        {f.office}
      </h2>
      <address className="mt-3.5 flex gap-2.5 text-[14px] not-italic leading-relaxed text-cream-100/85 ta:text-[13px]">
        <MapPin aria-hidden className="mt-1 size-4 shrink-0 text-cream-300" />
        {t.info.address}
      </address>
      {/* side by side when the card is wide enough for both labels, stacked otherwise (Tamil needs more room) */}
      <div className="mt-4 grid grid-cols-1 gap-2 @[13rem]:grid-cols-2 ta:@max-[15.5rem]:grid-cols-1">
        <a href={`tel:${SITE.phone}`} className={cn(action, "bg-cream-100 text-brand-500 ta:text-[12px] max-[359px]:ta:text-[11px]", FOCUS)}>
          <Phone aria-hidden className="size-4 shrink-0" />
          <span className="truncate">{f.callShort}</span>
        </a>
        <a
          href={whatsappLink(t.info.whatsappMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(action, "bg-whatsapp text-brand-900", FOCUS)}
        >
          <FaWhatsapp aria-hidden className="size-4 shrink-0" />
          WhatsApp
        </a>
      </div>
      <a
        href={`tel:${SITE.phone}`}
        className={cn("mx-auto mt-1 flex min-h-11 w-fit items-center rounded px-2 text-center text-[13px] font-semibold tracking-wide text-cream-100/75 tabular-nums hover:text-white", FOCUS)}
      >
        {SITE.phoneDisplay}
      </a>

      <div className="mt-4 border-t border-cream-300/15 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-cream-300 ta:text-[12px] ta:normal-case ta:tracking-normal">{f.hoursTitle}</h3>
          {open !== null && <OpenBadge open={open} openLabel={f.openNow} closedLabel={f.closedNow} />}
        </div>
        <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] text-cream-100/85 ta:text-[12.5px]">
          <CalendarDays aria-hidden className="size-4 shrink-0 text-cream-300" />
          {f.days}
          <span aria-hidden className="text-cream-300/50">
            ·
          </span>
          <Clock aria-hidden className="size-4 shrink-0 text-cream-300" />
          <span className="font-bold">{f.time}</span>
        </p>
      </div>
    </div>
  );
}
