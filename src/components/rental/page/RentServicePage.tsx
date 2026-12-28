"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import { RENT_ICON } from "@/components/services/icons";
import StepsServicePage from "@/components/services/shared/StepsServicePage";
import { rentFaq } from "@/lib/morePages";
import { RENT_IDS, RENT_PATH, rentPath, type RentId } from "@/lib/site";
import FindPlace from "../FindPlace";

/** /services/rental/<slug> — one kind of rental search on its own page, with the "Find me a place" form */
export default function RentServicePage({ id }: { id: RentId }) {
  const { t, lang } = useLanguage();
  const rx = t.rent;
  const c = rx.pages.common;
  const page = rx.pages.items[id];
  const item = rx.items[id];
  const name = t.serviceNames[id];
  const seo = { ...rx.seo, areasTitle: c.areasTitle, servicesTitle: c.relatedTitle, faqTitle: c.faqTitle.replace("{service}", name), faq: rentFaq(t, id, lang) };
  return (
    <StepsServicePage
      idPrefix="rent-service"
      parent={{ href: RENT_PATH, label: rx.eyebrow }}
      h1={page.h1}
      name={name}
      intro={page.intro}
      Icon={RENT_ICON[id]}
      stepsTitle={c.stepsTitle}
      steps={item.steps}
      includedTitle={c.includedTitle}
      tagline={item.tagline}
      points={item.points}
      action={<FindPlace key={id} type={id} />}
      whyTitle={c.whyTitle}
      why={page.why}
      allLabel={c.allServices}
      seo={seo}
      related={RENT_IDS.filter((x) => x !== id).map((x) => ({ key: x, href: rentPath(x), name: t.serviceNames[x], Icon: RENT_ICON[x] }))}
      glow="rgb(127 227 255 / 0.25)"
    />
  );
}
