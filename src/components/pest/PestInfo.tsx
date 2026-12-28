"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import { PEST_ICON } from "@/components/services/icons";
import ServiceSeoInfo from "@/components/services/shared/ServiceSeoInfo";
import { PEST_IDS, pestPath } from "@/lib/site";

/** Pest control page: towns served, links to each pest's own page, and the FAQ */
export default function PestInfo() {
  const { t } = useLanguage();
  const services = PEST_IDS.map((id) => ({ key: id, href: pestPath(id), name: t.serviceNames[id], Icon: PEST_ICON[id] }));
  return <ServiceSeoInfo idPrefix="pest" seo={t.pest.seo} services={services} className="pb-16 pt-6 sm:pb-24 sm:pt-8" />;
}
