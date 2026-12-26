"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { whatsappLink } from "@/lib/site";

const BTN =
  "flex h-12 items-center justify-center gap-2 rounded-2xl px-6 text-[14px] font-bold outline-none transition-all focus-visible:ring-2 focus-visible:ring-cream-100/70 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-500 ta:text-[13px]";

/** Closing call to action: WhatsApp booking + back to home */
export default function PageCta() {
  const { t } = useLanguage();
  return (
    <section aria-labelledby="page-cta-title" className="bg-cream-50 px-4 pb-16 pt-6 min-[360px]:px-5 sm:px-8 sm:pb-24">
      <div className="relative mx-auto flex max-w-7xl flex-col items-start gap-5 overflow-hidden rounded-[28px] bg-brand-500 p-6 text-cream-100 shadow-glow sm:rounded-[36px] sm:p-10 lg:flex-row lg:items-center lg:justify-between lg:p-14">
        <div aria-hidden className="absolute -right-24 -top-24 size-72 rounded-full bg-[radial-gradient(closest-side,rgb(141_191_159/0.35),transparent)]" />
        <div className="relative">
          <h2 id="page-cta-title" className="text-[clamp(1.6rem,6vw,2.75rem)] font-bold leading-tight ta:text-[clamp(1.3rem,4.6vw,2.1rem)]">
            {t.page.ctaTitle}
          </h2>
          <p className="mt-2 max-w-lg text-[14.5px] text-cream-100/75 sm:text-base ta:text-[13.5px]">{t.page.ctaText}</p>
        </div>
        <div className="relative flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:gap-3">
          <a
            href={whatsappLink(t.info.whatsappMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${BTN} bg-cream-100 text-brand-500 hover:-translate-y-0.5 hover:bg-white`}
          >
            <FaWhatsapp aria-hidden className="size-5 text-whatsapp" />
            {t.hero.ctaPrimary}
          </a>
          <Link href="/" className={`${BTN} text-cream-100 ring-1 ring-cream-100/25 hover:bg-white/10`}>
            <ArrowLeft aria-hidden className="size-4" />
            {t.page.back}
          </Link>
        </div>
      </div>
    </section>
  );
}
