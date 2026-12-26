"use client";

import { Phone } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { useEditingField } from "@/hooks/useEditingField";
import { SITE, whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";

const btn =
  "flex h-12 min-w-0 items-center justify-center gap-2 rounded-xl px-2 text-sm font-bold leading-none outline-none transition-transform active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-sage-600 focus-visible:ring-offset-2 ta:text-[13px] max-[359px]:ta:text-[12px] motion-reduce:active:scale-100";

/**
 * Phones: Call / WhatsApp bar in the thumb zone.
 * Steps out of the way while a form field is focused (the keyboard would push it over the field).
 */
export default function MobileDock() {
  const { t } = useLanguage();
  const editing = useEditingField();

  return (
    <div
      className={cn(
        "dock-enter-up fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 md:hidden print:hidden",
        "transition-[translate,visibility] duration-300",
        editing && "invisible translate-y-[150%]"
      )}
    >
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-cream-50/90 p-2 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-xl">
        <a href={`tel:${SITE.phone}`} className={cn(btn, "bg-brand-500 text-cream-100 shadow-glow")}>
          <Phone aria-hidden className="size-4 shrink-0" />
          <span className="truncate">{t.actions.callNow}</span>
        </a>
        <a
          href={whatsappLink(t.info.whatsappMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(btn, "bg-white text-ink ring-1 ring-brand-500/15")}
        >
          <FaWhatsapp aria-hidden className="size-5 shrink-0 text-whatsapp" />
          <span className="truncate">{t.actions.whatsapp}</span>
        </a>
      </div>
    </div>
  );
}
