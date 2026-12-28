"use client";

import { PartyPopper } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { EVENT_ICON } from "@/components/services/icons";
import BookCard from "@/components/services/shared/BookCard";
import StepsServicePage from "@/components/services/shared/StepsServicePage";
import { eventFaq } from "@/lib/morePages";
import { EVENT_IDS, EVENT_PATH, eventPath, type EventId } from "@/lib/site";
import { inSentence } from "@/lib/subPages";

/** /services/events/<slug> — one occasion on its own page */
export default function EventServicePage({ id }: { id: EventId }) {
  const { t, lang } = useLanguage();
  const ex = t.event;
  const c = ex.pages.common;
  const page = ex.pages.items[id];
  const item = ex.items[id];
  const name = t.serviceNames[id];
  const seo = {
    ...ex.seo,
    areasTitle: c.areasTitle.replace("{service}", inSentence(name, lang)),
    servicesTitle: c.relatedTitle,
    faqTitle: c.faqTitle.replace("{service}", name),
    faq: eventFaq(t, id, lang),
  };
  return (
    <StepsServicePage
      idPrefix="event-service"
      parent={{ href: EVENT_PATH, label: ex.eyebrow }}
      h1={page.h1}
      name={name}
      intro={page.intro}
      Icon={EVENT_ICON[id]}
      stepsTitle={c.stepsTitle}
      steps={item.steps}
      includedTitle={c.includedTitle}
      tagline={item.tagline}
      points={item.points}
      action={<BookCard Icon={PartyPopper} text={c.bookText} bookLabel={ex.book} message={item.message} />}
      whyTitle={c.whyTitle}
      why={page.why}
      allLabel={c.allServices}
      seo={seo}
      related={EVENT_IDS.filter((x) => x !== id).map((x) => ({ key: x, href: eventPath(x), name: t.serviceNames[x], Icon: EVENT_ICON[x] }))}
      glow="rgb(231 184 74 / 0.3)"
    />
  );
}
