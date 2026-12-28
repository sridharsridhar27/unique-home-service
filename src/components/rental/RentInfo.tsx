"use client";

import { useLanguage } from "@/components/providers/LanguageProvider";
import { RENT_ICON } from "@/components/services/icons";
import ServiceSeoInfo from "@/components/services/shared/ServiceSeoInfo";
import { RENT_IDS, rentPath } from "@/lib/site";

/** Rental page: towns served, links to each service's own page, and the FAQ */
export default function RentInfo() {
  const { t } = useLanguage();
  const services = RENT_IDS.map((id) => ({ key: id, href: rentPath(id), name: t.serviceNames[id], Icon: RENT_ICON[id] }));
  return <ServiceSeoInfo idPrefix="rent" seo={t.rent.seo} services={services} className="pb-16 pt-6 sm:pb-24 sm:pt-8" />;
}
