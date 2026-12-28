"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Wrench } from "lucide-react";
import ContactDock from "@/components/layout/ContactDock";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { SERVICE_ICON } from "@/components/services/icons";
import BookCard from "@/components/services/shared/BookCard";
import IncludedCard from "@/components/services/shared/IncludedCard";
import SeoHeading from "@/components/services/shared/SeoHeading";
import ServiceSeoInfo from "@/components/services/shared/ServiceSeoInfo";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { techFaq, type TechId } from "@/lib/techPages";
import { TECH_PATH, TECH_SERVICE_IDS, techPath } from "@/lib/site";
import { inSentence } from "@/lib/subPages";

/*
 * /services/technical/<slug> — one technical service on its own page:
 * keyword heading + intro, common problems with their usual cause, what's included + book,
 * how we work (inspect → diagnose → repair & test), then areas, the FAQ and links to the other services.
 */
export default function TechServicePage({ id }: { id: TechId }) {
  const { t, lang } = useLanguage();
  const tx = t.tech;
  const page = tx.pages.items[id];
  const c = tx.pages.common;
  const item = tx.items[id];
  const name = t.serviceNames[id];
  const Icon = SERVICE_ICON[id];
  const service = inSentence(name, lang);

  const seo = useMemo(
    () => ({
      ...tx.seo,
      areasTitle: c.areasTitle.replace("{service}", service),
      servicesTitle: c.relatedTitle,
      faqTitle: c.faqTitle.replace("{service}", name),
      faq: techFaq(t, id, lang),
    }),
    [tx.seo, c, service, name, t, id, lang]
  );
  const related = TECH_SERVICE_IDS.filter((x) => x !== id).map((x) => ({ key: x, href: techPath(x), name: t.serviceNames[x], Icon: SERVICE_ICON[x] }));

  return (
    <>
      <Navbar />
      <main id="top" className="pb-24 md:pb-0">
        {/* heading + intro + common problems */}
        <section aria-labelledby="tech-service-title" className="relative isolate overflow-x-clip bg-cream-50 pb-8 sm:pb-12">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -left-40 -top-20 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgb(199_217_203/0.8),transparent)] lg:size-[680px]" />
            <div className="absolute inset-0 bg-[radial-gradient(rgb(23_61_50/0.06)_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_at_30%_10%,black,transparent_60%)]" />
          </div>

          <div key={lang} className="mx-auto grid max-w-7xl gap-8 px-4 pt-24 min-[360px]:px-5 sm:px-8 sm:pt-32 lg:grid-cols-[1fr_0.95fr] lg:items-end lg:gap-12 lg:pt-36">
            <div className="min-w-0">
              <Breadcrumb current={name} parent={{ href: TECH_PATH, label: tx.eyebrow }} />
              <SeoHeading id="tech-service-title" text={page.h1} />
              <p className="mt-4 font-display text-[clamp(2.1rem,9vw,4.25rem)] font-bold leading-[1.02] tracking-tight text-ink ta:text-[clamp(1.55rem,6.6vw,3rem)] ta:leading-[1.25]">
                {name}
              </p>
              <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-ink-soft sm:text-lg ta:text-[13.5px] ta:sm:text-base">{page.intro}</p>
            </div>

            <div className="relative isolate min-w-0 overflow-hidden rounded-[28px] bg-brand-500 p-5 text-cream-100 shadow-[0_30px_60px_-30px_rgb(10_31_25/0.55)] sm:p-7">
              <div aria-hidden className="absolute -right-20 -top-20 -z-10 size-64 rounded-full bg-[radial-gradient(closest-side,rgb(127_227_255/0.25),transparent)]" />
              <div className="flex items-center gap-2.5">
                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15">
                  <Icon className="size-5 text-cream-300" />
                </span>
                <h2 className="text-[20px] font-bold leading-tight sm:text-[24px] ta:text-[17px] ta:sm:text-[20px]">{c.problemsTitle}</h2>
              </div>
              <ul className="mt-5 grid gap-3">
                {item.problems.map((p) => (
                  <li key={p.label} className="rounded-2xl bg-white/[0.06] px-4 py-3 ring-1 ring-white/10">
                    <h3 className="font-sans text-[15px] font-bold tracking-normal ta:text-[14px]">{p.label}</h3>
                    <p className="mt-0.5 text-[13px] leading-snug text-cream-100/75 ta:text-[12.5px]">
                      <span className="font-semibold text-cream-300">{c.causeLabel}:</span> {p.diagnosis}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* what's included + book */}
        <section aria-label={tx.includedTitle} className="bg-cream-50 pb-4 sm:pb-6">
          <div key={`${id}-${lang}`} className="mx-auto grid max-w-7xl items-stretch gap-4 px-4 min-[360px]:px-5 sm:gap-6 sm:px-8 lg:grid-cols-[1.2fr_1fr]">
            <IncludedCard Icon={Icon} title={name} tagline={item.tagline} includedTitle={tx.includedTitle} points={item.points} />
            <BookCard Icon={Wrench} text={c.bookText} bookLabel={item.cta} message={item.message} />
          </div>
        </section>

        {/* how we work */}
        <section aria-labelledby="tech-why-title" className="bg-cream-50 px-4 pt-6 min-[360px]:px-5 sm:px-8 sm:pt-8">
          <div className="mx-auto max-w-7xl rounded-[26px] bg-white p-5 ring-1 ring-brand-500/10 sm:p-7 lg:p-9">
            <h2 id="tech-why-title" className="text-[clamp(1.35rem,5vw,2rem)] font-bold leading-tight text-ink ta:text-[clamp(1.1rem,4.2vw,1.55rem)] ta:leading-snug">
              {c.whyTitle}
            </h2>
            <ol className="mt-4 flex flex-wrap gap-2">
              {tx.steps.map((step, i) => (
                <li
                  key={step}
                  className="flex items-center gap-2 rounded-full bg-cream-50 py-1.5 pl-1.5 pr-3.5 text-[13px] font-semibold text-brand-500 ring-1 ring-brand-500/10 ta:text-[12.5px]"
                >
                  <span aria-hidden className="grid size-6 place-items-center rounded-full bg-brand-500 font-display text-[11px] font-bold text-cream-100">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
            <p className="mt-4 max-w-3xl text-[14.5px] leading-relaxed text-ink-soft sm:text-base ta:text-[13.5px]">{page.why}</p>
            <Link
              href={TECH_PATH}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl px-1 text-[14px] font-bold text-brand-500 outline-none hover:text-brand-600 focus-visible:ring-2 focus-visible:ring-sage-600/50 ta:text-[13px]"
            >
              <ArrowLeft aria-hidden className="size-4" />
              {c.allServices}
            </Link>
          </div>
        </section>

        <ServiceSeoInfo idPrefix="tech-service" seo={seo} services={related} className="pb-16 sm:pb-24" />
      </main>
      <Footer />
      <ContactDock />
    </>
  );
}
