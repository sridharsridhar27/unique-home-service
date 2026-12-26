"use client";

import type { ComponentType, ReactNode } from "react";
import { Phone } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { SITE, whatsappLink } from "@/lib/site";

type Props = {
  Icon: ComponentType<{ className?: string }>;
  text: string;
  bookLabel: string;
  /** pre-filled WhatsApp message */
  message: string;
  /** decorative background (grid lines, glows) */
  decor?: ReactNode;
};

const BTN =
  "flex min-h-12 items-center justify-center gap-2 rounded-full px-5 py-2 text-center text-[14.5px] font-bold leading-tight outline-none transition-colors focus-visible:ring-2 focus-visible:ring-cream-100/70 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-500 ta:text-[13px]";

/** Dark "talk to us" card: a short line + WhatsApp (pre-filled) and Call buttons */
export default function BookCard({ Icon, text, bookLabel, message, decor }: Props) {
  const { t } = useLanguage();
  return (
    <div className="relative isolate flex flex-col justify-between overflow-hidden rounded-[28px] bg-brand-500 p-5 text-cream-100 sm:p-7">
      {decor}
      <div>
        <span aria-hidden className="grid size-11 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15">
          <Icon className="size-5 text-cream-300" />
        </span>
        <p className="mt-4 text-[15px] leading-relaxed text-cream-100/85 sm:text-[16.5px] ta:text-[13.5px]">{text}</p>
      </div>
      <div className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <a href={whatsappLink(message)} target="_blank" rel="noopener noreferrer" className={`${BTN} bg-cream-100 text-brand-500 hover:bg-white`}>
          <FaWhatsapp aria-hidden className="size-5 shrink-0 text-whatsapp" />
          {bookLabel}
        </a>
        <a href={`tel:${SITE.phone}`} className={`${BTN} text-cream-100 ring-1 ring-white/25 hover:bg-white/10`}>
          <Phone aria-hidden className="size-4 shrink-0" />
          {t.actions.callNow}
        </a>
      </div>
    </div>
  );
}
