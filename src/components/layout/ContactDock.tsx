"use client";

import { useEffect, useState } from "react";
import { Phone } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { SITE, whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";

export default function ContactDock() {
  const { t } = useLanguage();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setShow(true), 800);
    return () => clearTimeout(id);
  }, []);

  const wa = whatsappLink(t.info.whatsappMessage);

  return (
    <>
      {/* Mobile: sticky bottom action bar (thumb zone) */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 transition-transform duration-700 ease-out md:hidden",
          show ? "translate-y-0" : "translate-y-[150%]"
        )}
      >
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-cream-50/90 p-2 shadow-soft ring-1 ring-brand-500/10 backdrop-blur-xl">
          <a
            href={`tel:${SITE.phone}`}
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-500 text-sm font-bold leading-none text-cream-100 shadow-glow transition-transform active:scale-[0.97]"
          >
            <Phone className="size-4" />
            {t.actions.callNow}
          </a>
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-white text-sm font-bold leading-none text-ink ring-1 ring-brand-500/15 transition-transform active:scale-[0.97]"
          >
            <FaWhatsapp className="size-5 text-whatsapp" />
            {t.actions.whatsapp}
          </a>
        </div>
      </div>

      {/* Tablet / desktop: floating WhatsApp button */}
      <a
        href={wa}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t.actions.whatsapp}
        className={cn(
          "fixed bottom-6 right-6 z-30 hidden size-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-[0_10px_30px_-8px_rgb(37_211_102/0.7)] transition-all duration-500 hover:scale-110 md:flex",
          show ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
        )}
      >
        <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-whatsapp opacity-30" />
        <FaWhatsapp className="relative size-7" />
      </a>
    </>
  );
}
