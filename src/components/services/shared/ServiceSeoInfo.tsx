"use client";

import type { ComponentType } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, MapPin } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import type { Dictionary } from "@/content/en";
import { GOOGLE_REVIEWS_URL } from "@/lib/reviews";
import { GALLERY_PATH } from "@/lib/site";
import { cn, joinAreas } from "@/lib/utils";

/** the SEO text block every service page carries in its dictionary section */
export type SeoBlock = Dictionary["services"]["seo"];
export type SeoService = { key: string; href: string; name: string; Icon: ComponentType<{ className?: string }> };

const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-sage-600/50 focus-visible:ring-offset-2";

/**
 * Text for search engines and for people who want details before booking:
 * the towns we serve, links to every service on the page, and an FAQ. Shared by the service pages.
 * The FAQ uses native <details>, so every answer is in the HTML (and readable without JavaScript).
 */
export default function ServiceSeoInfo({
  idPrefix,
  seo,
  services,
  className,
}: {
  idPrefix: string;
  seo: SeoBlock;
  services: readonly SeoService[];
  /** spacing around the block, which differs a little per page */
  className?: string;
}) {
  const { t, lang } = useLanguage();
  const areas = t.footer.areaList;

  return (
    <section aria-labelledby={`${idPrefix}-areas-title`} className={cn("bg-cream-50 px-4 pb-6 pt-10 min-[360px]:px-5 sm:px-8 sm:pt-16", className)}>
      <div className="mx-auto grid max-w-7xl gap-5 lg:grid-cols-[1fr_1.15fr] lg:gap-8">
        {/* areas + services */}
        <div className="flex min-w-0 flex-col gap-5">
          <div className="rounded-[26px] bg-white p-5 ring-1 ring-brand-500/10 sm:p-7">
            <h2
              id={`${idPrefix}-areas-title`}
              className="text-[clamp(1.35rem,5vw,2rem)] font-bold leading-tight text-ink ta:text-[clamp(1.1rem,4.2vw,1.55rem)] ta:leading-snug"
            >
              {seo.areasTitle}
            </h2>
            <p className="mt-3 text-[14.5px] leading-relaxed text-ink-soft ta:text-[13.5px]">{seo.areasText}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {areas.map((a) => (
                <li
                  key={a}
                  className="flex items-center gap-1.5 rounded-full bg-cream-50 px-3 py-1.5 text-[13px] font-semibold text-brand-500 ring-1 ring-brand-500/10 ta:text-[12.5px]"
                >
                  <MapPin aria-hidden className="size-3.5 text-sage-600" />
                  {a}
                </li>
              ))}
            </ul>
          </div>

          <nav aria-labelledby={`${idPrefix}-list-title`} className="rounded-[26px] bg-white p-5 ring-1 ring-brand-500/10 sm:p-7">
            <h2 id={`${idPrefix}-list-title`} className="text-[clamp(1.2rem,4.4vw,1.6rem)] font-bold text-ink ta:text-[clamp(1.05rem,3.8vw,1.35rem)]">
              {seo.servicesTitle}
            </h2>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {services.map(({ key, href, name, Icon }) => (
                <li key={key} className="min-w-0">
                  <Link
                    href={href}
                    className={cn(
                      "group flex min-h-11 items-center gap-2.5 rounded-xl px-2 py-1.5 text-[14px] font-semibold text-ink transition-colors hover:bg-cream-50 ta:text-[13px]",
                      FOCUS
                    )}
                  >
                    <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-500 text-cream-100">
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0">{name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* FAQ */}
        <div className="min-w-0 rounded-[26px] bg-white p-5 ring-1 ring-brand-500/10 sm:p-7">
          <h2 className="text-[clamp(1.35rem,5vw,2rem)] font-bold leading-tight text-ink ta:text-[clamp(1.1rem,4.2vw,1.55rem)] ta:leading-snug">
            {seo.faqTitle}
          </h2>
          <div className="mt-4 divide-y divide-brand-500/10">
            {seo.faq.map((item, i) => (
              <details key={item.q} className="group py-1" open={i === 0}>
                <summary
                  className={cn(
                    "flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-lg py-2 text-left text-[15px] font-bold text-ink ta:text-[14px] [&::-webkit-details-marker]:hidden",
                    FOCUS
                  )}
                >
                  <h3 className="font-sans text-[inherit] font-bold tracking-normal">{item.q}</h3>
                  <ChevronDown aria-hidden className="size-4 shrink-0 text-sage-600 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
                </summary>
                <p className="pb-3 pr-6 text-[14px] leading-relaxed text-ink-soft ta:text-[13px]">
                  {item.a.replace("{areas}", joinAreas(areas, lang))}
                </p>
                {"links" in item && (
                  <div className="flex flex-wrap gap-2 pb-3">
                    {((item as { links?: readonly string[] }).links ?? []).includes("gallery") && (
                      <Link
                        href={GALLERY_PATH}
                        className={cn("flex h-10 items-center gap-1.5 rounded-xl bg-brand-500 px-4 text-[13px] font-bold text-cream-100 hover:bg-brand-600", FOCUS)}
                      >
                        {seo.gallery}
                        <ArrowUpRight aria-hidden className="size-4" />
                      </Link>
                    )}
                    {((item as { links?: readonly string[] }).links ?? []).includes("reviews") && (
                      <a
                        href={GOOGLE_REVIEWS_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn("flex h-10 items-center gap-1.5 rounded-xl px-4 text-[13px] font-bold text-brand-500 ring-1 ring-brand-500/20 hover:bg-cream-50", FOCUS)}
                      >
                        {seo.reviews}
                        <ArrowUpRight aria-hidden className="size-4" />
                      </a>
                    )}
                  </div>
                )}
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
