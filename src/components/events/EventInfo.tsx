"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import { EVENT_ICON } from "@/components/services/icons";
import ServiceSeoInfo from "@/components/services/shared/ServiceSeoInfo";
import { EVENT_IDS, eventPath } from "@/lib/site";

/** Events page: towns served, links to each service's own page, and the FAQ */
export default function EventInfo() {
  const { t } = useLanguage();
  const services = EVENT_IDS.map((id) => ({ key: id, href: eventPath(id), name: t.serviceNames[id], Icon: EVENT_ICON[id] }));
  return <ServiceSeoInfo idPrefix="event" seo={t.event.seo} services={services} className="pb-16 pt-6 sm:pb-24 sm:pt-8" />;
}
