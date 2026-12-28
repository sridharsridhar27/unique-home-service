"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import { SERVICE_ICON } from "@/components/services/icons";
import ServiceSeoInfo from "@/components/services/shared/ServiceSeoInfo";
import { TECH_SERVICE_IDS, techPath } from "@/lib/site";

/** Technical services page: towns served, links to each service's own page, and the FAQ */
export default function TechInfo() {
  const { t } = useLanguage();
  const services = TECH_SERVICE_IDS.map((id) => ({ key: id, href: techPath(id), name: t.serviceNames[id], Icon: SERVICE_ICON[id] }));
  return <ServiceSeoInfo idPrefix="tech-info" seo={t.tech.seo} services={services} className="pb-16 pt-2 sm:pb-24 sm:pt-4" />;
}
