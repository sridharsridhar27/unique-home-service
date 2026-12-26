"use client";

import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { whatsappLink } from "@/lib/site";

/**
 * Tablet / desktop: round WhatsApp button, bottom-right.
 * The attention ring pulses a few times after it appears, then stops (no endless animation).
 */
export default function FloatingWhatsApp() {
  const { t } = useLanguage();
  return (
    <a
      href={whatsappLink(t.info.whatsappMessage)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.actions.whatsapp}
      className="dock-enter-pop group fixed bottom-6 right-6 z-30 hidden size-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-[0_10px_30px_-8px_rgb(37_211_102/0.7)] outline-none transition-transform duration-300 hover:scale-110 focus-visible:ring-4 focus-visible:ring-brand-500/40 md:flex print:hidden motion-reduce:hover:scale-100"
    >
      <span
        aria-hidden
        className="absolute inset-0 animate-ping rounded-full bg-whatsapp opacity-30 [animation-delay:1.3s] [animation-iteration-count:4] [animation-fill-mode:backwards] group-hover:hidden motion-reduce:hidden"
      />
      <FaWhatsapp aria-hidden className="relative size-7" />
    </a>
  );
}
