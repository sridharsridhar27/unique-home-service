"use client";

import { HardHat } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { BUILD_ICON } from "@/components/services/icons";
import BookCard from "@/components/services/shared/BookCard";
import StepsServicePage from "@/components/services/shared/StepsServicePage";
import { buildFaq } from "@/lib/morePages";
import { BUILD_IDS, BUILD_PATH, buildPath, type BuildId } from "@/lib/site";
import { inSentence } from "@/lib/subPages";

/** /services/construction/<slug> — one kind of construction work on its own page */
export default function BuildServicePage({ id }: { id: BuildId }) {
  const { t, lang } = useLanguage();
  const bx = t.build;
  const c = bx.pages.common;
  const page = bx.pages.items[id];
  const item = bx.items[id];
  const name = t.serviceNames[id];
  const seo = {
    ...bx.seo,
    areasTitle: c.areasTitle.replace("{service}", inSentence(name, lang)),
    servicesTitle: c.relatedTitle,
    faqTitle: c.faqTitle.replace("{service}", name),
    faq: buildFaq(t, id, lang),
  };
  return (
    <StepsServicePage
      idPrefix="build-service"
      parent={{ href: BUILD_PATH, label: bx.eyebrow }}
      h1={page.h1}
      name={name}
      intro={page.intro}
      Icon={BUILD_ICON[id]}
      stepsTitle={c.stepsTitle}
      steps={item.steps}
      includedTitle={c.includedTitle}
      tagline={item.tagline}
      points={item.points}
      action={<BookCard Icon={HardHat} text={bx.bookText} bookLabel={bx.book} message={item.message} />}
      whyTitle={c.whyTitle}
      why={page.why}
      allLabel={c.allServices}
      seo={seo}
      related={BUILD_IDS.filter((x) => x !== id).map((x) => ({ key: x, href: buildPath(x), name: t.serviceNames[x], Icon: BUILD_ICON[x] }))}
      glow="rgb(127 227 255 / 0.25)"
    />
  );
}
