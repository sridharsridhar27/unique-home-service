"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import { SERVICE_ICON } from "@/components/services/icons";
import ServiceSeoInfo from "@/components/services/shared/ServiceSeoInfo";
import { SERVICE_IDS, cleaningPath } from "@/lib/site";

/** Cleaning page: towns served, links to the 7 cleaning service pages, and the cleaning FAQ */
export default function CleaningInfo() {
  const { t } = useLanguage();
  const services = SERVICE_IDS.map((id) => ({ key: id, href: cleaningPath(id), name: t.serviceNames[id], Icon: SERVICE_ICON[id] }));
  return <ServiceSeoInfo idPrefix="cleaning" seo={t.services.seo} services={services} />;
}
