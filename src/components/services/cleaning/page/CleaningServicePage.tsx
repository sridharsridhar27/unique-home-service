"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import ContactDock from "@/components/layout/ContactDock";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import BeforeAfter from "@/components/gallery/BeforeAfter";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { SERVICE_ICON } from "@/components/services/icons";
import BookCard from "@/components/services/shared/BookCard";
import IncludedCard from "@/components/services/shared/IncludedCard";
import SeoHeading from "@/components/services/shared/SeoHeading";
import ServiceSeoInfo from "@/components/services/shared/ServiceSeoInfo";
import { photoPath } from "@/components/services/WipeLayers";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { cleaningFaq, inSentence, type CleaningId } from "@/lib/cleaningPages";
import { CLEANING_PATH, SERVICE_IDS, cleaningPath } from "@/lib/site";
import PageCta from "../PageCta";

/*
 * /services/cleaning/<slug> — one cleaning service on its own page:
 * keyword heading, real before/after photos, what's included + booking, why it matters,
 * then areas, the FAQ and links to the other cleaning services.
 */
export default function CleaningServicePage({ id }: { id: CleaningId }) {
  const { t, lang } = useLanguage();
  const s = t.services;
  const page = s.pages.items[id];
  const c = s.pages.common;
  const item = s.items[id];
  const name = t.serviceNames[id];
  const Icon = SERVICE_ICON[id];
  const service = inSentence(name, lang);

  // the shared areas + FAQ block, with "related services" pointing to the other six pages
  const seo = useMemo(
    () => ({
      ...s.seo,
      areasTitle: c.areasTitle.replace("{service}", service),
      servicesTitle: c.relatedTitle,
      faqTitle: c.faqTitle.replace("{service}", name),
      faq: cleaningFaq(t, id, lang),
    }),
    [s.seo, c, service, name, t, id, lang]
  );
  const related = SERVICE_IDS.filter((x) => x !== id).map((x) => ({ key: x, href: cleaningPath(x), name: t.serviceNames[x], Icon: SERVICE_ICON[x] }));

  return (
    <>
      <Navbar />
      <main id="top" className="pb-24 md:pb-0">
        {/* heading + intro + before/after */}
        <section aria-labelledby="clean-service-title" className="relative isolate overflow-x-clip bg-cream-50 pb-8 sm:pb-12">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -left-40 -top-20 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.8),transparent)] lg:size-[680px]" />
            <div className="absolute inset-0 bg-[radial-gradient(rgb(23_61_50/0.06)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_30%_10%,black,transparent_60%)]" />
          </div>

          <div key={lang} className="mx-auto grid max-w-7xl gap-8 px-4 pt-24 min-[360px]:px-5 sm:px-8 sm:pt-32 lg:grid-cols-[1fr_1.05fr] lg:items-end lg:gap-12 lg:pt-36">
            <div className="min-w-0">
              <Breadcrumb current={name} parent={{ href: CLEANING_PATH, label: t.menu.cleaningTitle }} />
              <SeoHeading id="clean-service-title" text={page.h1} />
              <p className="mt-4 font-display text-[clamp(2.1rem,9vw,4.25rem)] font-bold leading-[1.02] tracking-tight text-ink ta:text-[clamp(1.55rem,6.6vw,3rem)] ta:leading-[1.25]">
                {name}
              </p>
              <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">{page.intro}</p>
              <ul className="mt-5 flex flex-wrap gap-2">
                {item.chips.map((chip) => (
                  <li
                    key={chip}
                    className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12.5px] font-semibold text-brand-500 ring-1 ring-brand-500/10 ta:text-[12px]"
                  >
                    <Sparkles aria-hidden className="size-3.5 text-sage-600" />
                    {chip}
                  </li>
                ))}
              </ul>
            </div>

            <figure className="min-w-0">
              <BeforeAfter
                before={photoPath(id, "before")}
                after={photoPath(id, "after")}
                alt={lang === "en" ? `${name} in Tirupattur` : name}
                beforeLabel={s.before}
                afterLabel={s.after}
                compareLabel={c.compare}
                className="aspect-[4/3] w-full rounded-[26px] shadow-[0_30px_60px_-30px_rgb(10_31_25/0.55)] ring-1 ring-brand-500/10"
              />
              <figcaption className="mt-3 text-[13px] text-ink-soft ta:text-[12.5px]">
                <span className="font-bold text-ink">{c.photosTitle}.</span> {c.photosText}
              </figcaption>
            </figure>
          </div>
        </section>

        {/* what's included + book */}
        <section aria-label={c.includedTitle} className="bg-cream-50 pb-4 sm:pb-6">
          <div key={`${id}-${lang}`} className="mx-auto grid max-w-7xl items-stretch gap-4 px-4 min-[360px]:px-5 sm:gap-6 sm:px-8 lg:grid-cols-[1.2fr_1fr]">
            <IncludedCard Icon={Icon} title={name} tagline={item.tagline} includedTitle={c.includedTitle} points={item.points} />
            <BookCard Icon={Icon} text={c.bookText} bookLabel={c.book} message={item.message} />
          </div>
        </section>

        {/* why it matters */}
        <section aria-labelledby="clean-why-title" className="bg-cream-50 px-4 pt-6 min-[360px]:px-5 sm:px-8 sm:pt-8">
          <div className="mx-auto max-w-7xl rounded-[26px] bg-white p-5 ring-1 ring-brand-500/10 sm:p-7 lg:p-9">
            <h2 id="clean-why-title" className="text-[clamp(1.35rem,5vw,2rem)] font-bold leading-tight text-ink ta:text-[clamp(1.1rem,4.2vw,1.55rem)] ta:leading-snug">
              {c.whyTitle}
            </h2>
            <p className="mt-3 max-w-3xl text-[14.5px] leading-relaxed text-ink-soft sm:text-base ta:text-[13.5px]">{page.why}</p>
            <Link
              href={CLEANING_PATH}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl px-1 text-[14px] font-bold text-brand-500 outline-none hover:text-brand-600 focus-visible:ring-2 focus-visible:ring-sage-600/50 ta:text-[13px]"
            >
              <ArrowLeft aria-hidden className="size-4" />
              {c.allServices}
            </Link>
          </div>
        </section>

        <ServiceSeoInfo idPrefix="clean-service" seo={seo} services={related} />
        <PageCta />
      </main>
      <Footer />
      <ContactDock />
    </>
  );
}
